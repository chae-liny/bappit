"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, ChevronRight, X,
  ArrowLeftRight, CornerDownRight,
} from "lucide-react";
import { RecipeIngredientCtaButtons } from "@/components/RecipeIngredientCtaButtons";
import { Badge } from "@/components/ui/badge";
import { Chip } from "@/components/ui/chip";
import { SelectionButtonGroup } from "@/components/ui/selection-button-group";
import { loadRecipe, saveRecipe } from "@/lib/recipe-store";
import { getImageDataUrls } from "@/lib/image-store";
import { buildVerdictCacheKey, getCachedVerdict, setCachedVerdict } from "@/lib/verdict-cache";
import { Ingredient, SubstituteCandidate, ReplacementStatus, RecipeState, VerdictResult } from "@/lib/types";
import { selectKeyIngredientIds, patchVerdictWithCanonical } from "@/lib/recipe-utils";
import { isReplacementAvailable, resolveIngredientCta, resolveSubstituteStatus } from "@/lib/ingredient-resolution";
import { trackEvent } from "@/lib/analytics";
import { cn, formatIngredientAmount } from "@/lib/utils";
import { getInlineVerdict, getInlineVerdictFromIngredient, InlineVerdict } from "@/lib/dummy-data";
import { toast } from "sonner";
import { findDemoRecipeByHash, computeStaticVerdict } from "@/lib/demo-recipes";

const toLines = (text: string) => text.replace(/\s*\n\s*/g, " ").trim();

// ── 대체 재료 집계 헬퍼 ───────────────────────────────────────────────────────
// accepted_replacement_count: 사용자가 "있어요"를 명시적으로 선택한 수
// rejected_replacement_count: 사용자가 "없어요"를 명시적으로 선택한 수
// applied_replacement_count:  AI가 최종 레시피에 반영한 변경 총수 (sub + omit + method)
// auto_applied_count:         사용자 명시 선택 없이 AI가 substitute로 처리한 수
function countViewedByType(
  map: Map<string, "substitute" | "omit" | "method_change">,
  type: "substitute" | "omit" | "method_change"
): number {
  let count = 0;
  for (const v of map.values()) {
    if (v === type) count++;
  }
  return count;
}

function computeReplacementCounts(
  excluded: string[],
  replacementStatus: Record<string, "unconfirmed" | "have" | "dont_have">,
  verdictChanges: Array<{ ingredient_id: string; judgement: string }>
) {
  const substituted = verdictChanges.filter((c) => c.judgement === "substitute").length;
  const omitted = verdictChanges.filter((c) => c.judgement === "optional").length;
  const methodChanged = verdictChanges.filter((c) => c.judgement === "method_change").length;

  const accepted = excluded.filter((id) => replacementStatus[id] === "have").length;
  const rejected = excluded.filter((id) => replacementStatus[id] === "dont_have").length;

  // AI가 substitute로 처리했지만 사용자의 명시적 "있어요" 없이 자동 처리된 수
  const autoApplied = verdictChanges.filter(
    (c) =>
      c.judgement === "substitute" &&
      (replacementStatus[c.ingredient_id] == null ||
        replacementStatus[c.ingredient_id] === "unconfirmed")
  ).length;

  return {
    substituted_count: substituted,
    omitted_count: omitted,
    method_changed_count: methodChanged,
    accepted_replacement_count: accepted,
    rejected_replacement_count: rejected,
    applied_replacement_count: substituted + omitted + methodChanged,
    auto_applied_count: autoApplied,
  };
}

// ── 대체재 충돌 감지 헬퍼 ─────────────────────────────────────────────────────

function normalizeIngName(name: string): string {
  return name.trim().replace(/\s+/g, "").toLowerCase();
}

function isSameIngredient(a: string, b: string): boolean {
  const na = normalizeIngName(a);
  const nb = normalizeIngName(b);
  return na === nb || na.includes(nb) || nb.includes(na);
}

// substitute_info에서 candidates 배열 추출 (없으면 replacements에서 단일 후보 생성)
function getCandidates(ing: Ingredient): SubstituteCandidate[] {
  const si = ing.substitute_info;
  if (!si || si.judgement !== "substitute") return [];
  if (si.candidates && si.candidates.length > 0) return si.candidates;
  if (si.replacements.length > 0) {
    return [{ priority: 1, replacements: si.replacements, guidance: si.guidance, taste_note: si.taste_note ?? null }];
  }
  return [];
}

// 현재 excluded 상태에서 유효한 첫 번째 후보의 인덱스(-1이면 없음)
function getActiveCandidateIdx(
  ing: Ingredient,
  excludedIds: string[],
  allIngredients: Ingredient[]
): number {
  const candidates = getCandidates(ing);
  if (candidates.length === 0) return -1;

  const excludedIngredients = allIngredients.filter((i) => excludedIds.includes(i.id));

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (isReplacementAvailable(c.replacements, excludedIngredients, ing.id)) {
      return i;
    }
  }
  return -1;
}

// 1순위 후보를 무효화시킨 excluded 재료명 목록 (충돌 원인)
function getConflictCausers(
  ing: Ingredient,
  excludedIds: string[],
  allIngredients: Ingredient[]
): string[] {
  const candidates = getCandidates(ing);
  if (candidates.length === 0) return [];
  const activeIdx = getActiveCandidateIdx(ing, excludedIds, allIngredients);
  if (activeIdx === 0) return []; // 1순위 후보가 유효 → 충돌 없음

  const bestCandidate = candidates[0];
  const excludedNames = allIngredients
    .filter((i) => excludedIds.includes(i.id) && i.id !== ing.id)
    .map((i) => i.name);

  const causers = new Set<string>();
  for (const r of bestCandidate.replacements) {
    for (const en of excludedNames) {
      if (isSameIngredient(en, r.name)) causers.add(en);
    }
  }
  return [...causers];
}

// 충돌 원인 텍스트 생성
function buildConflictReason(
  causers: string[],
  displayState: IngredientDisplayState
): string | null {
  if (causers.length === 0) return null;
  const causerText = causers.join(", ");
  if (displayState === "optional_fallback" || displayState === "method_change_fallback") {
    return `${causerText}도 없어 기존 대체 방법을 사용할 수 없어요.`;
  }
  if (displayState === "failed") {
    return `${causerText}도 없어 사용할 수 있는 대체 방법이 없어요.`;
  }
  return `${causerText}도 없어 대체 방법을 변경했어요.`;
}

// 현재 excluded 상태 기준으로 유효한 후보를 반영한 InlineVerdict 반환
function getFilteredVerdict(
  ing: Ingredient,
  excludedIds: string[],
  allIngredients: Ingredient[]
): InlineVerdict | null {
  const baseVerdict = getInlineVerdictFromIngredient(ing) ?? getInlineVerdict(ing.id);
  if (!baseVerdict) return null;
  if (baseVerdict.judgement !== "substitute") return baseVerdict;

  const candidates = getCandidates(ing);
  if (candidates.length === 0) return { ...baseVerdict, replacements: [] };

  const excludedIngredients = allIngredients.filter((i) => excludedIds.includes(i.id));

  for (const c of candidates) {
    if (isReplacementAvailable(c.replacements, excludedIngredients, ing.id)) {
      return {
        ...baseVerdict,
        replacements: c.replacements.map((r) => ({ ...r, emoji: null })),
        reason: c.guidance,
        taste_note: c.taste_note ?? null,
      };
    }
  }

  // 유효한 후보 없음
  return {
    ...baseVerdict,
    judgement: "uncertain" as const,
    replacements: [],
    reason: "추천한 대체 재료도 현재 없어요.",
  };
}

// ── 대체 판정 단계 ──────────────────────────────────────────────────────────

type IngredientDisplayState =
  | "not_excluded"
  | "essential_missing"
  | "optional"
  | "method_change"
  | "uncertain"
  | "substitute_unconfirmed"
  | "substitute_have"
  | "substitute_omitted"
  | "substitute_required"
  | "substitute_uncertain"
  | "optional_fallback"
  | "method_change_fallback"
  | "failed";

function getSubstituteDisplayState(ing: Ingredient, status: ReplacementStatus | undefined): IngredientDisplayState {
  const resolution = resolveSubstituteStatus(status, ing.substitute_info?.can_omit);
  if (resolution === "substitute") return "substitute_have";
  if (resolution === "omit") return "substitute_omitted";
  if (resolution === "unresolvable") return "substitute_required";
  if (resolution === "uncertain") return "substitute_uncertain";
  return "substitute_unconfirmed";
}

function getDisplayState(
  ing: Ingredient,
  excludedIds: string[],
  allIngredients: Ingredient[],
  replStatus: Record<string, ReplacementStatus>
): IngredientDisplayState {
  if (!excludedIds.includes(ing.id)) return "not_excluded";
  if (ing.importance === "essential") return "essential_missing";

  const fv = getFilteredVerdict(ing, excludedIds, allIngredients);
  if (!fv) return "uncertain";

  if (fv.judgement === "optional") return "optional";
  if (fv.judgement === "method_change") return "method_change";

  if (fv.judgement === "uncertain") {
    if (ing.substitute_info?.judgement === "substitute" && replStatus[ing.id] === "dont_have") {
      return getSubstituteDisplayState(ing, replStatus[ing.id]);
    }
    return "uncertain";
  }

  if (fv.judgement === "substitute") {
    const status = replStatus[ing.id];
    if (fv.replacements.length === 0) {
      // No concrete substitute candidates: use importance/can_omit as fallback
      if (ing.importance === "optional" || ing.substitute_info?.can_omit === true) {
        return "optional";
      }
      return status === "dont_have" ? getSubstituteDisplayState(ing, status) : "uncertain";
    }
    return getSubstituteDisplayState(ing, status);
  }

  return "uncertain";
}

// ── 조사 헬퍼 ──────────────────────────────────────────────────────────────

function eulReul(name: string): string {
  const code = name.charCodeAt(name.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0 ? "을" : "를";
  return "를";
}

function uroRo(name: string): string {
  const last = name.trimEnd();
  const code = last.charCodeAt(last.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const j = (code - 0xac00) % 28;
    return j === 0 || j === 8 ? "로" : "으로";
  }
  return "으로";
}

function iGa(name: string): string {
  const code = name.charCodeAt(name.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0 ? "이" : "가";
  return "이";
}

function waGwa(name: string): string {
  const code = name.charCodeAt(name.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0 ? "과" : "와";
  return "과";
}

function buildEssentialMissingHint(names: string[]): string {
  const second = "레시피를 정리하고 재료가 준비되면 만들어 보세요.";
  if (names.length === 1) {
    return `${names[0]}${iGa(names[0])} 필요해요.\n${second}`;
  }
  if (names.length === 2) {
    // 첫 번째 이름이 길면 '외 1개' 형식
    if (names[0].length >= 8 || names[0].length + names[1].length > 12) {
      return `${names[0]} 외 1개 재료가 필요해요.\n${second}`;
    }
    return `${names[0]}${waGwa(names[0])} ${names[1]}${iGa(names[1])} 필요해요.\n${second}`;
  }
  return `${names[0]} 외 ${names.length - 1}개 재료가 필요해요.\n${second}`;
}

// 판정 카드 노출 순서: 0=필수, 1=대체 가능·기타, 2=없어도 무방
function cardSortPriority(ds: IngredientDisplayState): number {
  if (ds === "essential_missing") return 0;
  if (ds === "optional" || ds === "optional_fallback" || ds === "substitute_omitted") return 2;
  return 1;
}

// 기존 재료에 취소선 적용 여부: 대체 재료 확보·생략·조리법 변경으로 확정된 상태
function isBaseStrikethrough(ds: IngredientDisplayState): boolean {
  return (
    ds === "substitute_have" ||
    ds === "substitute_omitted" ||
    ds === "optional" ||
    ds === "optional_fallback" ||
    ds === "method_change" ||
    ds === "method_change_fallback"
  );
}

function unresolvedMessage(ingName: string): string {
  const p = eulReul(ingName);
  return `${ingName}${p} 대신할 재료를 찾지 못했어요.\n이 레시피는 ${ingName}${p} 준비한 뒤 만들어 보세요.`;
}

// ── 상태 뱃지 ────────────────────────────────────────────────────────────────

function StatusBadge({ ds, isEssential }: { ds: IngredientDisplayState; isEssential: boolean }) {
  if (isEssential || ds === "essential_missing") {
    return <Badge variant="essential" className="rounded-full">필수 재료</Badge>;
  }
  if (ds === "substitute_unconfirmed" || ds === "substitute_have") {
    return <Badge variant="substitute" className="rounded-full">대체 가능</Badge>;
  }
  if (ds === "substitute_omitted") {
    return <Badge variant="optional" className="rounded-full">없어도 무방</Badge>;
  }
  if (ds === "substitute_required" || ds === "failed") {
    return <Badge variant="replacement_needed" className="rounded-full">대체재 필요</Badge>;
  }
  if (ds === "substitute_uncertain") {
    return <Badge variant="uncertain" className="rounded-full">판단 불가</Badge>;
  }
  if (ds === "optional" || ds === "optional_fallback") {
    return <Badge variant="optional" className="rounded-full">없어도 무방</Badge>;
  }
  if (ds === "method_change" || ds === "method_change_fallback") {
    return <Badge variant="method_change" className="rounded-full">조리법 변경</Badge>;
  }
  if (ds === "uncertain") {
    return <Badge variant="uncertain" className="rounded-full">판단 불가</Badge>;
  }
  return null;
}

// ── 메인 컴포넌트 ─────────────────────────────────────────────────────────────

export default function RecipeIngredientPage({ recipeId }: { recipeId: string }) {
  const router = useRouter();

  const [state, setState] = useState<RecipeState | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [excluded, setExcluded] = useState<string[]>([]);
  const [showOriginal, setShowOriginal] = useState(false);
  const [originalImageIndex, setOriginalImageIndex] = useState(0);
  const [imageDataUrls, setImageDataUrls] = useState<string[]>([]);
  const [replacementStatus, setReplacementStatus] = useState<Record<string, ReplacementStatus>>({});
  const [isPersonalizing, setIsPersonalizing] = useState(false);
  const [bottomCtaHeight, setBottomCtaHeight] = useState(160);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const ctaAreaRef = useRef<HTMLDivElement>(null);
  const pendingAutoScrollId = useRef<string | null>(null);
  const highlightTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 재료 확인 화면 진입 시각 (소요 시간 계산용)
  const reviewStartTimeRef = useRef<number>(Date.now());

  // 대체 추천 항목 노출 집계 (중복 방지)
  const viewedReplacementsRef = useRef<Map<string, "substitute" | "omit" | "method_change">>(new Map());

  // 재료 선택 변경 횟수 (Personalization Requested 속성용)
  const selectionChangeCountRef = useRef(0);

  // ── Load ──

  useEffect(() => {
    const loaded = loadRecipe(recipeId);
    if (!loaded) {
      toast.error("저장된 조리 순서를 확인할 수 없어요. 레시피를 다시 입력해 주세요.", { id: "recipe-reanalysis" });
      router.replace("/");
      return;
    }
    setState(loaded);
    // in-memory store 우선 (현재 세션 직접 업로드 이미지, 다중 이미지 지원)
    const stored = getImageDataUrls(recipeId);
    if (stored.length > 0) {
      setImageDataUrls(stored);
    } else if (loaded.imageDataUrl) {
      // sessionStorage에서 복원한 단일 이미지 (새로고침 등)
      setImageDataUrls([loaded.imageDataUrl]);
    }
    const rawIngredients = loaded.correctedIngredients ?? loaded.extraction.ingredients;
    const idIndex = (id: string) => parseInt(id.replace(/\D/g, "") || "9999", 10);
    const sortedIngredients = [...rawIngredients].sort((a, b) => {
      const aE = a.importance === "essential" ? 0 : 1;
      const bE = b.importance === "essential" ? 0 : 1;
      if (aE !== bE) return aE - bE;
      return idIndex(a.id) - idIndex(b.id);
    });
    setIngredients(sortedIngredients);
    setExcluded(loaded.excluded ?? []);
    setReplacementStatus(loaded.replacementStatus ?? {});

    // canonicalKeyIngredientIds가 없으면 최초 1회 계산 후 저장 (기준 데이터 확정)
    if (!loaded.canonicalKeyIngredientIds) {
      const canonicalIds = selectKeyIngredientIds(rawIngredients);
      saveRecipe({ ...loaded, canonicalKeyIngredientIds: canonicalIds });
    }
    reviewStartTimeRef.current = Date.now();
    trackEvent("Ingredient Review Viewed", {
      ingredient_count: loaded.extraction.ingredients.length,
      recipe_id: recipeId,
      journey_id: loaded.journeyId,
      input_type: loaded.inputType,
      missing_ingredient_count: (loaded.excluded ?? []).length,
    });
  }, [recipeId, router]);

  // Replacement Viewed: 대체 추천 카드가 화면에 50% 이상 노출될 때 최초 1회 기록
  useEffect(() => {
    if (!state || excluded.length === 0) return;

    const observers: IntersectionObserver[] = [];

    document.querySelectorAll<HTMLElement>("[data-replacement-id]").forEach((el) => {
      const id = el.dataset.replacementId;
      if (!id || viewedReplacementsRef.current.has(id)) return;

      const ing = ingredients.find((i) => i.id === id);
      if (!ing) return;

      const ds = getDisplayState(ing, excluded, ingredients, replacementStatus);
      if (ds === "not_excluded" || ds === "essential_missing") return;

      const replacementType: "substitute" | "omit" | "method_change" =
        ds === "optional" || ds === "optional_fallback" || ds === "substitute_omitted"
          ? "omit"
          : ds === "method_change" || ds === "method_change_fallback"
          ? "method_change"
          : "substitute";

      const obs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && !viewedReplacementsRef.current.has(id)) {
            viewedReplacementsRef.current.set(id, replacementType);
            const replacementCount = document.querySelectorAll("[data-replacement-id]").length;
            trackEvent("Replacement Viewed", {
              input_type: state.inputType,
              journey_id: state.journeyId,
              recipe_id: recipeId,
              replacement_id: id,
              replacement_count: replacementCount,
              replacement_type: replacementType,
              missing_ingredient_count: excluded.length,
            });
            obs.disconnect();
          }
        },
        { threshold: 0.5 }
      );
      obs.observe(el);
      observers.push(obs);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, [excluded, ingredients, replacementStatus, state, recipeId]);

  const persist = useCallback((patch: Partial<RecipeState>) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      saveRecipe(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const cta = ctaAreaRef.current;
    if (!cta) return;

    const updateCtaHeight = () => {
      setBottomCtaHeight(Math.ceil(cta.getBoundingClientRect().height));
    };
    updateCtaHeight();

    const observer = new ResizeObserver(updateCtaHeight);
    observer.observe(cta);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const targetId = pendingAutoScrollId.current;
    if (!targetId) return;
    pendingAutoScrollId.current = null;

    let cancelled = false;
    let frame = 0;
    frame = window.requestAnimationFrame(() => {
      const card = document.getElementById(`detail-${targetId}`);
      if (!card) return;

      const settleAndScroll = async () => {
        const animations = card.getAnimations();
        await Promise.all(animations.map((animation) => animation.finished.catch(() => undefined)));
        if (cancelled) return;

        frame = window.requestAnimationFrame(() => {
          if (cancelled || !card.isConnected) return;

          let scrollContainer: HTMLElement | null = card.parentElement;
          while (scrollContainer && scrollContainer !== document.body && scrollContainer !== document.documentElement) {
            const overflowY = window.getComputedStyle(scrollContainer).overflowY;
            if (/(auto|scroll|overlay)/.test(overflowY) && scrollContainer.scrollHeight > scrollContainer.clientHeight) break;
            scrollContainer = scrollContainer.parentElement;
          }

          const usesDocumentScroll = !scrollContainer ||
            scrollContainer === document.body ||
            scrollContainer === document.documentElement;
          const scrollBounds = !scrollContainer ||
            scrollContainer === document.body ||
            scrollContainer === document.documentElement
            ? { top: 0, bottom: window.visualViewport?.height ?? window.innerHeight }
            : scrollContainer.getBoundingClientRect();
          const cardRect = card.getBoundingClientRect();
          const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? scrollBounds.top;
          const ctaTop = ctaAreaRef.current?.getBoundingClientRect().top ?? scrollBounds.bottom;
          const safeTop = Math.max(scrollBounds.top, headerBottom) + 24;
          const safeBottom = Math.min(scrollBounds.bottom, ctaTop) - 24;
          const availableHeight = safeBottom - safeTop;

          let scrollDelta = 0;
          if (cardRect.height > availableHeight) {
            scrollDelta = cardRect.bottom - safeBottom;
          } else if (cardRect.bottom > safeBottom) {
            scrollDelta = cardRect.bottom - safeBottom;
          } else if (cardRect.top < safeTop) {
            scrollDelta = cardRect.top - safeTop;
          }

          if (Math.abs(scrollDelta) <= 1) return;

          if (usesDocumentScroll) {
            const root = document.scrollingElement;
            if (!root) return;
            const maxScrollTop = root.scrollHeight - root.clientHeight;
            const targetScrollTop = Math.max(0, Math.min(maxScrollTop, root.scrollTop + scrollDelta));
            window.scrollTo({ top: targetScrollTop, behavior: "smooth" });
          } else if (scrollContainer) {
            const maxScrollTop = scrollContainer.scrollHeight - scrollContainer.clientHeight;
            const targetScrollTop = Math.max(0, Math.min(maxScrollTop, scrollContainer.scrollTop + scrollDelta));
            scrollContainer.scrollTo({ top: targetScrollTop, behavior: "smooth" });
          }
        });
      };

      void settleAndScroll();
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
    };
  }, [excluded]);

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    };
  }, []);

  // ── 첫 번째 미선택 대체 재료로 스크롤 + 하이라이트 ──

  function scrollToFirstUnconfirmed() {
    const firstUnconfirmed = ingredients
      .filter((i) => excluded.includes(i.id))
      .find((i) => getDisplayState(i, excluded, ingredients, replacementStatus) === "substitute_unconfirmed");
    if (!firstUnconfirmed) return;

    const questionEl = document.getElementById(`unconfirmed-${firstUnconfirmed.id}`);
    if (!questionEl) return;

    const rect = questionEl.getBoundingClientRect();
    const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 0;
    const ctaTop = ctaAreaRef.current?.getBoundingClientRect().top ?? window.innerHeight;
    const safeTop = headerBottom + 24;
    const safeBottom = ctaTop - 24;

    const isFullyVisible = rect.top >= safeTop && rect.bottom <= safeBottom;

    if (!isFullyVisible) {
      const safeHeight = safeBottom - safeTop;
      const desiredTop = safeTop + (safeHeight - rect.height) / 2;
      const scrollTarget = window.scrollY + (rect.top - desiredTop);
      window.scrollTo({ top: Math.max(0, scrollTarget), behavior: "smooth" });
    }

    if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    setHighlightedId(firstUnconfirmed.id);
    highlightTimeoutRef.current = setTimeout(() => setHighlightedId(null), 1500);
  }

  // ── 토글 ──

  function toggleExcluded(id: string) {
    const ing = ingredients.find((i) => i.id === id);
    selectionChangeCountRef.current += 1;
    if (excluded.includes(id)) {
      pendingAutoScrollId.current = null;
      // 제외 해제: 해당 재료 삭제 + 다른 카드 후보 변경 감지
      const newExcluded = excluded.filter((e) => e !== id);
      setReplacementStatus((prev) => {
        const next = { ...prev };
        delete next[id];
        for (const otherId of newExcluded) {
          const otherIng = ingredients.find((i) => i.id === otherId);
          if (!otherIng) continue;
          const oldIdx = getActiveCandidateIdx(otherIng, excluded, ingredients);
          const newIdx = getActiveCandidateIdx(otherIng, newExcluded, ingredients);
          if (oldIdx !== newIdx) delete next[otherId];
        }
        return next;
      });
      setExcluded(newExcluded);
      trackEvent("Ingredient Selection Changed", {
        ingredient_name: ing?.name,
        category: ing?.category,
        importance: ing?.importance,
        is_selected: false,
        excluded_count: newExcluded.length,
        recipe_id: recipeId,
        journey_id: state?.journeyId,
        input_type: state?.inputType,
      });
    } else {
      pendingAutoScrollId.current = id;
      // 제외 추가: 다른 카드 후보 변경 감지
      const newExcluded = [...excluded, id];
      setReplacementStatus((prev) => {
        const next = { ...prev };
        for (const otherId of excluded) {
          const otherIng = ingredients.find((i) => i.id === otherId);
          if (!otherIng) continue;
          const oldIdx = getActiveCandidateIdx(otherIng, excluded, ingredients);
          const newIdx = getActiveCandidateIdx(otherIng, newExcluded, ingredients);
          if (oldIdx !== newIdx) delete next[otherId];
        }
        return next;
      });
      setExcluded(newExcluded);
      trackEvent("Ingredient Selection Changed", {
        ingredient_name: ing?.name,
        category: ing?.category,
        importance: ing?.importance,
        is_selected: true,
        excluded_count: newExcluded.length,
        recipe_id: recipeId,
        journey_id: state?.journeyId,
        input_type: state?.inputType,
      });
    }
  }

  function setReplStatus(ingId: string, s: ReplacementStatus) {
    if (highlightedId === ingId) {
      setHighlightedId(null);
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
    }
    setReplacementStatus((prev) => ({ ...prev, [ingId]: s }));
    const ing = ingredients.find((i) => i.id === ingId);
    trackEvent("Replacement Status Set", {
      ingredient_name: ing?.name,
      status: s,
      recipe_id: recipeId,
      journey_id: state?.journeyId,
      input_type: state?.inputType,
      replacement_id: ingId,
    });
  }

  function resetAll() {
    pendingAutoScrollId.current = null;
    setExcluded([]);
    setReplacementStatus({});
  }

  // ── CTA 계산 ──

  let showPersonalized = false;
  let personalizedDisabled = false;
  let ctaHint: string | null = null;
  let unconfirmedCount = 0;

  if (excluded.length > 0) {
    const displayStates = ingredients
      .filter((i) => excluded.includes(i.id))
      .map((ing) => getDisplayState(ing, excluded, ingredients, replacementStatus));
    const ctaResolution = resolveIngredientCta(displayStates);
    unconfirmedCount = displayStates.filter((state) => state === "substitute_unconfirmed").length;

    if (ctaResolution === "unresolvable") {
      const essentialMissing = ingredients.filter(
        (i) => excluded.includes(i.id) &&
          getDisplayState(i, excluded, ingredients, replacementStatus) === "essential_missing"
      );
      ctaHint = essentialMissing.length > 0
        ? buildEssentialMissingHint(essentialMissing.map((i) => i.name))
        : "지금 재료로는 만들기 어려워요.\n레시피를 먼저 정리해 두고, 재료를 준비한 뒤 만들어 보세요.";
    } else if (ctaResolution === "uncertain") {
      ctaHint = "재료 판정을 확인할 수 없어 맞춤 레시피를 만들 수 없어요.\n원본 레시피를 먼저 확인해 주세요.";
    } else if (ctaResolution === "unconfirmed") {
      showPersonalized = true;
      personalizedDisabled = true;
      ctaHint = unconfirmedCount > 0 ? `대체 재료 유무를 ${unconfirmedCount}개 확인해 주세요.` : null;
    } else if (ctaResolution === "ready") {
      showPersonalized = true;
      const substituteItems: { ingName: string; repNames: string[] }[] = [];
      const omitItems: string[] = [];
      const methodItems: string[] = [];
      for (const ing of ingredients.filter((i) => excluded.includes(i.id))) {
        const ds = getDisplayState(ing, excluded, ingredients, replacementStatus);
        if (ds === "substitute_have") {
          const fv = getFilteredVerdict(ing, excluded, ingredients);
          substituteItems.push({ ingName: ing.name, repNames: (fv?.replacements ?? []).map((r) => r.name) });
        } else if (ds === "optional" || ds === "optional_fallback") {
          omitItems.push(ing.name);
        } else if (ds === "method_change" || ds === "method_change_fallback") {
          methodItems.push(ing.name);
        } else if (ds === "substitute_omitted") {
          omitItems.push(ing.name);
        }
      }
      const totalChanges = substituteItems.length + omitItems.length + methodItems.length;
      if (totalChanges === 1) {
        if (substituteItems.length === 1) {
          const { ingName, repNames } = substituteItems[0];
          const repDisplay = repNames.join(" + ");
          const lastRep = repNames[repNames.length - 1] ?? repDisplay;
          ctaHint = `${ingName}${eulReul(ingName)} ${repDisplay}${uroRo(lastRep)} 대체해요.`;
        } else if (omitItems.length === 1) {
          ctaHint = `${omitItems[0]}${eulReul(omitItems[0])} 생략해요.`;
        } else if (methodItems.length === 1) {
          ctaHint = `${methodItems[0]} 없이 조리할 수 있도록 바꿔요.`;
        }
      } else if (totalChanges > 1) {
        const hasMethod = methodItems.length > 0;
        const typeCount = [substituteItems.length > 0, omitItems.length > 0, hasMethod].filter(Boolean).length;
        if (hasMethod && typeCount > 1) {
          ctaHint = `변경 사항 ${totalChanges}개를 레시피에 반영해요.`;
        } else if (hasMethod) {
          ctaHint = "조리 방법을 변경해요.";
        } else if (substituteItems.length > 0 && omitItems.length === 0) {
          ctaHint = `재료 ${substituteItems.length}개를 대체해요.`;
        } else if (omitItems.length > 0 && substituteItems.length === 0) {
          ctaHint = `재료 ${omitItems.length}개를 생략해요.`;
        } else {
          ctaHint = `재료 ${substituteItems.length}개를 대체하고 ${omitItems.length}개를 생략해요.`;
        }
      }
    }
  }

  // ── 이동 ──

  function goBasicRecipe() {
    let verdictResult: VerdictResult | undefined;
    let verdictIdResult: string | undefined;

    if (excluded.length > 0 && state) {
      const simpleChanges = excluded
        .map((id) => {
          const ing = ingredients.find((i) => i.id === id);
          if (!ing) return null;
          return {
            ingredient_id: id,
            judgement: "optional" as const,
            replacements: [],
            reason: "재료 목록에서 제외했어요.",
            taste_note: null,
          };
        })
        .filter(Boolean) as VerdictResult["changes"];

      verdictResult = {
        changes: simpleChanges,
        final_ingredients: ingredients
          .filter((i) => !excluded.includes(i.id))
          .map((i) => ({
            name: i.name, amount: i.amount, suggested_amount: i.suggested_amount,
            category: i.category, emoji: i.emoji ?? null,
          })),
        final_steps: state.extraction.steps,
        tips: state.extraction.source_tips,
        warnings: [],
      };
      verdictIdResult = crypto.randomUUID();
    }

    persist({
      excluded,
      replacementStatus,
      correctedIngredients: ingredients,
      verdict: verdictResult,
      verdictId: verdictIdResult,
      verdictSource: "basic",
    });
    trackEvent("Basic Recipe Saved", {
      recipe_id: recipeId,
      excluded_count: excluded.length,
      journey_id: state?.journeyId,
      input_type: state?.inputType,
      missing_ingredient_count: excluded.length,
      selection_change_count: selectionChangeCountRef.current,
      review_duration_ms: Date.now() - reviewStartTimeRef.current,
    });
    router.push(`/recipe/${recipeId}/card?tab=original&from=generation`);
  }

  async function goPersonalized() {
    if (personalizedDisabled || !showPersonalized || isPersonalizing) return;

    const attemptId = crypto.randomUUID();
    const personalizationStart = Date.now();
    trackEvent("Personalization Requested", {
      excluded_count: excluded.length,
      attempt_id: attemptId,
      recipe_id: recipeId,
      journey_id: state?.journeyId,
      input_type: state?.inputType,
      missing_ingredient_count: excluded.length,
      selection_change_count: selectionChangeCountRef.current,
      review_duration_ms: Date.now() - reviewStartTimeRef.current,
      total_replacement_viewed_count: viewedReplacementsRef.current.size,
      total_substitute_viewed_count: countViewedByType(viewedReplacementsRef.current, "substitute"),
    });

    setIsPersonalizing(true);

    try {
      // ingredients(정렬 후) = 서버 전송 순서 = correctedIngredients에 저장될 순서
      // = 원본 카드 otherIngredients 기준 → 맞춤 카드도 동일 순서로 맞춤
      const baseIngs = ingredients;
      const canonicalIds = state?.canonicalKeyIngredientIds ?? selectKeyIngredientIds(baseIngs);

      // 캐시 확인 — inputHash가 있을 때만 (없으면 캐시 미사용)
      const inputHash = state?.inputHash;
      const verdictKey = inputHash
        ? buildVerdictCacheKey(inputHash, excluded, replacementStatus)
        : null;

      if (verdictKey) {
        const cached = getCachedVerdict(verdictKey);
        if (cached) {
          const verdict = patchVerdictWithCanonical(cached.verdict, canonicalIds, baseIngs, excluded);
          persist({ excluded, verdict, verdictId: cached.verdictId, replacementStatus, correctedIngredients: ingredients, verdictSource: "personalized" });
          trackEvent("Recipe Personalized", {
            excluded_count: excluded.length,
            ...computeReplacementCounts(excluded, replacementStatus, verdict.changes),
            total_replacement_viewed_count: viewedReplacementsRef.current.size,
            total_substitute_viewed_count: countViewedByType(viewedReplacementsRef.current, "substitute"),
            recipe_id: recipeId,
            journey_id: state?.journeyId,
            input_type: state?.inputType,
            from_cache: true,
            attempt_id: attemptId,
            personalization_duration_ms: Date.now() - personalizationStart,
          });
          router.push(`/recipe/${recipeId}/card?tab=personalized&from=generation`);
          return;
        }
      }

      // 사전 등록 레시피: Gemini API 없이 정적 판정 계산
      const demoRecipe = inputHash ? findDemoRecipeByHash(inputHash) : null;
      if (demoRecipe) {
        const staticVerdict = computeStaticVerdict(demoRecipe, excluded, replacementStatus, baseIngs);
        if (!staticVerdict) {
          toast.error("필수 재료가 없어 맞춤 레시피를 만들 수 없어요. 대체 재료를 준비해 주세요.");
          setIsPersonalizing(false);
          return;
        }
        const verdictId = crypto.randomUUID();
        const verdict = patchVerdictWithCanonical(staticVerdict, canonicalIds, baseIngs, excluded);
        if (verdictKey) {
          try { setCachedVerdict(verdictKey, staticVerdict, verdictId); } catch { /* 무시 */ }
        }
        persist({ excluded, verdict, verdictId, replacementStatus, correctedIngredients: ingredients, verdictSource: "personalized" });
        trackEvent("Recipe Personalized", {
          excluded_count: excluded.length,
          ...computeReplacementCounts(excluded, replacementStatus, verdict.changes),
          total_replacement_viewed_count: viewedReplacementsRef.current.size,
          total_substitute_viewed_count: countViewedByType(viewedReplacementsRef.current, "substitute"),
          recipe_id: recipeId,
          journey_id: state?.journeyId,
          input_type: state?.inputType,
          from_cache: false,
          source: "demo",
          attempt_id: attemptId,
          personalization_duration_ms: Date.now() - personalizationStart,
        });
        router.push(`/recipe/${recipeId}/card?tab=personalized&from=generation`);
        return;
      }

      const res = await fetch("/api/verdict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          excludedIds: excluded,
          ingredients,
          steps: state?.extraction.steps ?? [],
          cooking_steps_version: state?.extraction.cooking_steps_version,
          title: state?.extraction.title ?? "",
          sourceTips: state?.extraction.source_tips ?? [],
          replacementStatus,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const errorCode = body.error ?? "verdict_failed";
        let errorMsg = "레시피를 정리하지 못했어요. 다시 시도해 주세요.";
        if (errorCode === "steps_require_reanalysis") {
          errorMsg = "원본 조리 순서를 확인할 수 없어요. 레시피를 다시 입력해 주세요.";
        } else if (errorCode === "ingredient_resolution_failed") {
          errorMsg = "대체 재료 보유 여부와 생략 가능 여부를 다시 확인해 주세요.";
        } else if (errorCode === "quota_exceeded") {
          errorMsg = "무료 사용 한도를 초과했어요. 잠시 후 다시 시도해 주세요.";
        }
        trackEvent("Personalization Failed", { error_code: errorCode, attempt_id: attemptId, recipe_id: recipeId, journey_id: state?.journeyId, input_type: state?.inputType });
        toast.error(errorMsg);
        return;
      }

      const rawVerdict: VerdictResult = await res.json();
      const verdictId = crypto.randomUUID();

      // canonical 기반 보정: is_key_ingredient 재결정 + final_ingredients 순서 고정
      const verdict = patchVerdictWithCanonical(rawVerdict, canonicalIds, baseIngs, excluded);

      // 성공한 결과를 캐시에 저장
      if (verdictKey) {
        try { setCachedVerdict(verdictKey, rawVerdict, verdictId); } catch { /* ignore */ }
      }

      persist({ excluded, verdict, verdictId, replacementStatus, correctedIngredients: ingredients, verdictSource: "personalized" });

      trackEvent("Recipe Personalized", {
        excluded_count: excluded.length,
        ...computeReplacementCounts(excluded, replacementStatus, verdict.changes),
        total_replacement_viewed_count: viewedReplacementsRef.current.size,
        total_substitute_viewed_count: countViewedByType(viewedReplacementsRef.current, "substitute"),
        recipe_id: recipeId,
        journey_id: state?.journeyId,
        input_type: state?.inputType,
        from_cache: false,
        attempt_id: attemptId,
        personalization_duration_ms: Date.now() - personalizationStart,
      });
      router.push(`/recipe/${recipeId}/card?tab=personalized&from=generation`);
    } catch {
      trackEvent("Personalization Failed", { error_code: "network_error", attempt_id: attemptId, recipe_id: recipeId, journey_id: state?.journeyId, input_type: state?.inputType });
      toast.error("레시피를 정리하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsPersonalizing(false);
    }
  }

  // ── 렌더 ──

  if (!state) {
    return (
      <div className="min-h-dvh sm:min-h-full flex items-center justify-center">
        <Spinner className="size-6 text-fg-neutral-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh sm:min-h-full flex flex-col">
      {/* Original image fullscreen overlay */}
      {showOriginal && (imageDataUrls.length > 0 || state.inputType === "sample") && (
        <div
          className="fixed sm:absolute inset-y-0 sm:inset-0 left-1/2 sm:left-0 -translate-x-1/2 sm:translate-x-0 w-full z-50 bg-bg-layer-overlay flex items-center justify-center"
          onClick={() => setShowOriginal(false)}
        >
          <button
            className="absolute top-[calc(1rem+env(safe-area-inset-top))] right-4 w-10 h-10 rounded-full bg-bg-layer-default/10 flex items-center justify-center text-fg-on-layer-overlay hover:bg-bg-layer-default/20 transition-colors"
            onClick={(e) => { e.stopPropagation(); setShowOriginal(false); }}
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageDataUrls[originalImageIndex] ?? "/image/원팬 나폴리탄.png"}
            alt={`원본 레시피 ${imageDataUrls.length > 1 ? `(${originalImageIndex + 1}/${imageDataUrls.length})` : ""}`}
            className="max-w-full max-h-full object-contain"
          />
          {/* 다중 이미지 이동 버튼 */}
          {imageDataUrls.length > 1 && (
            <>
              <button
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-bg-layer-default/20 flex items-center justify-center text-fg-on-layer-overlay hover:bg-bg-layer-default/30 transition-colors disabled:opacity-30"
                onClick={(e) => { e.stopPropagation(); setOriginalImageIndex((i) => Math.max(0, i - 1)); }}
                disabled={originalImageIndex === 0}
                aria-label="이전 이미지"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-bg-layer-default/20 flex items-center justify-center text-fg-on-layer-overlay hover:bg-bg-layer-default/30 transition-colors disabled:opacity-30"
                onClick={(e) => { e.stopPropagation(); setOriginalImageIndex((i) => Math.min(imageDataUrls.length - 1, i + 1)); }}
                disabled={originalImageIndex === imageDataUrls.length - 1}
                aria-label="다음 이미지"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              {/* 페이지 인디케이터 */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5">
                {imageDataUrls.map((_, i) => (
                  <div
                    key={i}
                    className={cn("w-1.5 h-1.5 rounded-full transition-colors", i === originalImageIndex ? "bg-fg-on-layer-overlay" : "bg-fg-on-layer-overlay/40")}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Header */}
      <div ref={headerRef} className="sticky top-0 z-20 bg-bg-layer-floating px-page-x py-4 pt-[calc(1rem+env(safe-area-inset-top))] flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="text-fg-neutral-primary hover:text-fg-neutral-primary transition-colors"
          aria-label="뒤로"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="type-heading-3 truncate flex-1">재료 확인</h1>
      </div>

      <div className={cn(
        "flex-1 w-full flex flex-col bg-bg-layer-floating",
        excluded.length === 0 && "pb-40 sm:pb-0"
      )}>
        <div className="flex-1 flex flex-col px-page-x pt-0 space-y-8">

          {/* 불러온 레시피 */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 min-h-12 rounded-lg bg-bg-neutral-muted mb-6">
            <p className="type-label text-fg-neutral-primary min-w-0 line-clamp-2">{state.extraction.title ?? "레시피"}</p>
            {(imageDataUrls.length > 0 || state.inputType === "sample") && (
              <button
                onClick={() => { setOriginalImageIndex(0); setShowOriginal(true); }}
                className="shrink-0 whitespace-nowrap text-[12px] font-medium text-fg-neutral-secondary hover:text-fg-neutral-primary transition-colors"
              >
                원본 보기
              </button>
            )}
          </div>

          {/* 안내 문구 */}
          <div className="!mt-0 mb-5">
            <h2 className="type-heading-2 text-fg-neutral-primary">
              없는 재료를 골라주세요.
            </h2>
            <p className="mt-1 type-body-2 text-fg-neutral-secondary">
              선택한 재료를 대체하거나 빼도 되는지 알려드려요.
            </p>
          </div>


          {/* 재료 태그 그리드 */}
          <div className="!mt-0 flex flex-col gap-5 flex-1">
            <div className="flex flex-wrap gap-2">
              {ingredients.map((ing) => (
                <Chip
                  key={ing.id}
                  name={ing.name}
                  amount={ing.amount ?? null}
                  suggestedAmount={ing.suggested_amount}
                  isSelected={excluded.includes(ing.id)}
                  onToggle={() => toggleExcluded(ing.id)}
                />
              ))}
            </div>

            {/* 선택한 재료 상세 안내 */}
            {excluded.length > 0 && (
              <div
                className="!bg-bg-layer-basement -mx-page-x flex-1 p-5 rounded-t-xl"
                style={{ paddingBottom: bottomCtaHeight + 24 }}
              >


                <div className="flex items-center justify-between mb-3">
                  <span className="type-label text-fg-neutral-primary">없는 재료 {excluded.length}개</span>
                  <button
                    onClick={resetAll}
                    className="type-caption text-fg-neutral-tertiary hover:text-fg-neutral-primary transition-colors"
                  >
                    초기화
                  </button>
                </div>

                <div className="space-y-3">
                  {[...excluded].sort((aId, bId) => {
                    const iA = ingredients.find((i) => i.id === aId);
                    const iB = ingredients.find((i) => i.id === bId);
                    if (!iA || !iB) return 0;
                    const pA = cardSortPriority(getDisplayState(iA, excluded, ingredients, replacementStatus));
                    const pB = cardSortPriority(getDisplayState(iB, excluded, ingredients, replacementStatus));
                    if (pA !== pB) return pA - pB;
                    return excluded.indexOf(aId) - excluded.indexOf(bId);
                  }).map((id) => {
                    const ing = ingredients.find((i) => i.id === id);
                    if (!ing) return null;
                    const isEssential = ing.importance === "essential";
                    const ds = getDisplayState(ing, excluded, ingredients, replacementStatus);
                    const fv = getFilteredVerdict(ing, excluded, ingredients);

                    return (
                      <div
                        key={id}
                        id={`detail-${id}`}
                        {...(!isEssential ? { "data-replacement-id": id } : {})}
                        className="rounded-lg bg-bg-layer-default overflow-hidden animate-in fade-in-0 slide-in-from-bottom-2 duration-200"
                      >
                        {/* 카드 헤더 */}
                        <div className="px-4 pt-4 pb-0 flex flex-col items-start gap-3">
                          <StatusBadge ds={ds} isEssential={isEssential} />
                          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                            <span className={cn(
                              "type-label",
                              isBaseStrikethrough(ds) && "line-through text-fg-neutral-tertiary"
                            )}>
                              {ing.name}
                            </span>
                            <span className={cn(
                              "type-caption text-fg-neutral-tertiary",
                              isBaseStrikethrough(ds) && "line-through"
                            )}>
                              {formatIngredientAmount(ing.amount, ing.suggested_amount)}
                            </span>
                          </div>
                        </div>

                        {/* 카드 본문 */}
                        {isEssential && ing.importance_reason && (
                          <p className="px-4 pb-4 pt-1 type-body-2 text-fg-neutral-secondary">
                            {toLines(ing.importance_reason)}
                          </p>
                        )}
                        {!isEssential && (
                          <div className="px-4 pb-4 pt-0.5">
                            <InlineVerdictSection
                              ing={ing}
                              displayState={ds}
                              filteredVerdict={fv}
                              conflictCausers={getConflictCausers(ing, excluded, ingredients)}
                              replStatus={replacementStatus}
                              setReplStatus={setReplStatus}
                              highlightedId={highlightedId}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Sticky CTA */}
      <div
        ref={ctaAreaRef}
        className={cn("fixed sm:sticky bottom-0 left-1/2 sm:left-auto -translate-x-1/2 sm:translate-x-0 w-full bg-bg-layer-default shadow-bottom px-page-x pb-[calc(1.25rem+env(safe-area-inset-bottom))]", ctaHint ? "pt-3" : "pt-5")}
      >
        <div>
          {ctaHint && (
            <p className="mb-2 type-caption text-fg-neutral-secondary text-center whitespace-pre-line">{ctaHint}</p>
          )}
          <RecipeIngredientCtaButtons
            showPersonalized={showPersonalized}
            personalizedDisabled={personalizedDisabled}
            isPersonalizing={isPersonalizing}
            onPersonalize={goPersonalized}
            onUseOriginal={goBasicRecipe}
            onDisabledPersonalizeClick={scrollToFirstUnconfirmed}
          />
        </div>
      </div>
    </div>
  );
}

// ─── 인라인 대체 판정 (카드 본문에서 사용) ───────────────────────────────────

function InlineVerdictSection({
  ing,
  displayState,
  filteredVerdict,
  conflictCausers,
  replStatus,
  setReplStatus,
  highlightedId,
}: {
  ing: Ingredient;
  displayState: IngredientDisplayState;
  filteredVerdict: InlineVerdict | null;
  conflictCausers: string[];
  replStatus: Record<string, ReplacementStatus>;
  setReplStatus: (ingId: string, s: ReplacementStatus) => void;
  highlightedId: string | null;
}) {
  const conflictReason = buildConflictReason(conflictCausers, displayState);

  if (displayState === "optional") {
    return (
      <p className="type-body-2 text-fg-neutral-secondary whitespace-pre-line">
        {toLines(filteredVerdict?.reason ?? "")}
      </p>
    );
  }

  if (displayState === "optional_fallback") {
    const note = ing.substitute_info?.omit_note;
    return (
      <div className="space-y-2">
        {conflictReason && (
          <p className="type-caption text-fg-neutral-secondary">{conflictReason}</p>
        )}
        <p className="type-body-2 text-fg-neutral-secondary whitespace-pre-line">
          {toLines(note ?? "없어도 완성할 수 있어요.")}
        </p>
      </div>
    );
  }

  if (displayState === "method_change") {
    if (!filteredVerdict) return null;
    const toolName = typeof filteredVerdict.tool === "string"
      ? filteredVerdict.tool
      : filteredVerdict.tool?.name ?? null;
    return (
      <div className="space-y-2">
        <p className="type-body-2 text-fg-neutral-secondary flex items-start gap-1.5">
          <ArrowLeftRight className="w-4 h-4 text-fg-neutral-tertiary shrink-0 mt-0.5" />
          <span className="whitespace-pre-line">{toLines(filteredVerdict.reason)}</span>
        </p>
        {filteredVerdict.taste_note && (
          <p className="type-body-2 text-fg-neutral-secondary whitespace-pre-line">{toLines(filteredVerdict.taste_note)}</p>
        )}
        {toolName && (
          <p className="type-body-2 text-fg-neutral-secondary">
            이 방법에는 <span className="type-label text-fg-neutral-primary">{toolName}</span>{iGa(toolName)} 필요해요.
          </p>
        )}
      </div>
    );
  }

  if (displayState === "method_change_fallback") {
    const fallback = ing.substitute_info?.method_change_fallback ?? "";
    return (
      <div className="space-y-2">
        {conflictReason && (
          <p className="type-caption text-fg-neutral-secondary">{conflictReason}</p>
        )}
        <p className="type-body-2 text-fg-neutral-secondary flex items-start gap-1.5">
          <ArrowLeftRight className="w-4 h-4 text-fg-neutral-tertiary shrink-0 mt-0.5" />
          <span className="whitespace-pre-line">{toLines(fallback)}</span>
        </p>
      </div>
    );
  }

  if (displayState === "uncertain") {
    return (
      <div className="space-y-2">
        {conflictReason && <p className="type-caption text-fg-neutral-secondary">{conflictReason}</p>}
        <p className="type-body-2 text-fg-neutral-secondary whitespace-pre-line">
          {toLines(filteredVerdict?.reason ?? "대체 및 생략 가능 여부를 판단할 수 없어요.")}
        </p>
      </div>
    );
  }

  if (
    displayState === "substitute_unconfirmed" ||
    displayState === "substitute_have" ||
    displayState === "substitute_omitted" ||
    displayState === "substitute_required" ||
    displayState === "substitute_uncertain"
  ) {
    if (!filteredVerdict || filteredVerdict.replacements.length === 0) return null;
    const reps = filteredVerdict.replacements;
    const status = replStatus[ing.id];
    const description = [filteredVerdict.reason, filteredVerdict.taste_note].filter(Boolean).join(" ");
    const questionText = reps.length === 1
      ? `${reps[0].name}${iGa(reps[0].name)} 있나요?`
      : "대체 재료가 모두 있나요?";
    const isSubstituteUnavailable = displayState === "substitute_omitted" ||
      displayState === "substitute_required" || displayState === "substitute_uncertain";

    return (
      <div>
        {/* 충돌 이유 (후보가 변경된 경우) */}
        {conflictReason && (
          <p className="mb-2 type-caption text-fg-neutral-secondary">{conflictReason}</p>
        )}

        {/* 대체 재료: CornerDownRight + 재료명·수량 */}
        <div className="flex items-start gap-1">
          <CornerDownRight className="w-4 h-4 text-fg-neutral-tertiary shrink-0 mt-1" />
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            {reps.map((r, i) => (
              <span key={i} className="whitespace-nowrap">
                {i > 0 && <span className="type-body-3 text-fg-neutral-tertiary mr-1">+</span>}
                <span className={cn(
                  "type-heading-3",
                  isSubstituteUnavailable && "text-fg-neutral-tertiary"
                )}>
                  {r.name}
                </span>
                <span className="type-body-2 text-fg-neutral-tertiary ml-1">{formatIngredientAmount(r.amount)}</span>
              </span>
            ))}
          </div>
        </div>

        {/* 대체 설명 */}
        {!isSubstituteUnavailable && description && (
          <p className="mt-1 type-body-2 text-fg-neutral-secondary whitespace-pre-line">
            {toLines(description)}
          </p>
        )}

        {displayState === "substitute_omitted" && (
          <p className="mt-1 type-body-2 text-fg-neutral-secondary whitespace-pre-line">
            {toLines(ing.substitute_info?.omit_note ?? "대체 재료 없이 생략해도 만들 수 있어요.")}
          </p>
        )}

        {displayState === "substitute_required" && (
          <p className="mt-1 type-body-2 text-fg-neutral-secondary whitespace-pre-line">
            {toLines(ing.importance_reason ?? "대체 재료 없이 생략하면 요리의 완성도가 크게 떨어져요.")}
          </p>
        )}

        {displayState === "substitute_uncertain" && (
          <p className="mt-1 type-body-2 text-fg-neutral-secondary whitespace-pre-line">
            생략 가능 여부를 판단할 수 없어 원래 재료가 필요해요.
          </p>
        )}

        {/* 보유 여부 질문 + 있어요/없어요 선택 버튼 */}
        <p id={`unconfirmed-${ing.id}`} className="mt-4 type-caption-strong text-fg-neutral-tertiary">{questionText}</p>
        <SelectionButtonGroup
          className="mt-2"
          value={status === "have" ? "have" : status === "dont_have" ? "dont_have" : null}
          onChange={(v) => setReplStatus(ing.id, v ?? "unconfirmed")}
          isHighlighted={highlightedId === ing.id}
        />
      </div>
    );
  }

  if (displayState === "failed") {
    return (
      <div className="space-y-2">
        {conflictReason && (
          <p className="type-caption text-fg-neutral-secondary">{conflictReason}</p>
        )}
        <p className="type-body-2 text-fg-neutral-secondary whitespace-pre-line">
          {unresolvedMessage(ing.name)}
        </p>
      </div>
    );
  }

  return null;
}
