"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Clock, Download, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IngredientCard } from "@/components/ui/ingredient-card";
import { RecipeFeedback } from "@/components/RecipeFeedback";
import { loadRecipe } from "@/lib/recipe-store";
import { FinalIngredient, Ingredient, RecipeState } from "@/lib/types";
import { selectKeyIngredientIds } from "@/lib/recipe-utils";
import { getDishEmoji } from "@/lib/emoji-map";
import { trackEvent } from "@/lib/analytics";
import { cn, formatIngredientAmount, normalizeUnitDisplay } from "@/lib/utils";
import { removeIngredientAmounts, selectCookingTips } from "@/lib/cooking-steps";

// iOS WebKit 여부 판별 (공유 시트 사용 여부 결정)
function isIOSWeb(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

// ─── Key ingredient selection (canonical-based) ──────────────────────────────

/**
 * state.canonicalKeyIngredientIds (기준 데이터) 기반 주재료 선정.
 * - 원본 탭: baseIngredients에서 canonical ID 순으로 FinalIngredient 반환
 * - 맞춤 탭: patchVerdictWithCanonical이 이미 is_key_ingredient를 보정했으므로
 *            final_ingredients에서 is_key_ingredient=true 순서대로 반환
 * canonicalIds 없으면 selectKeyIngredientIds() fallback.
 */
function getKeyIngredientsForOriginal(
  baseIngredients: Ingredient[],
  canonicalIds: string[] | undefined
): FinalIngredient[] {
  const ids = canonicalIds?.length
    ? canonicalIds
    : selectKeyIngredientIds(baseIngredients);
  const byId = new Map(baseIngredients.map((i) => [i.id, i]));
  return ids
    .map((id) => byId.get(id))
    .filter((i): i is Ingredient => !!i)
    .map((i) => ({
      name: i.name,
      amount: i.amount,
      suggested_amount: i.suggested_amount,
      category: i.category,
      emoji: i.emoji,
      is_key_ingredient: true,
    }));
}

function getKeyIngredientsForPersonalized(
  finalIngredients: FinalIngredient[]
): FinalIngredient[] {
  // patchVerdictWithCanonical이 순서를 이미 보정했으므로 필터만 수행
  return finalIngredients.filter((fi) => fi.is_key_ingredient === true);
}

function getKeyIngredientRows(items: FinalIngredient[]): FinalIngredient[][] {
  const n = items.length;
  if (n === 0) return [];
  if (n === 1) return [[items[0]]];
  const rows: FinalIngredient[][] = [];
  const remaining = [...items];
  const rem = n % 3;
  if (rem === 0) {
    while (remaining.length > 0) rows.push(remaining.splice(0, 3));
  } else if (rem === 1) {
    rows.push(remaining.splice(0, 2));
    if (remaining.length >= 2) rows.push(remaining.splice(0, 2));
    while (remaining.length > 0) rows.push(remaining.splice(0, 3));
  } else {
    rows.push(remaining.splice(0, 2));
    while (remaining.length > 0) rows.push(remaining.splice(0, 3));
  }
  return rows;
}

// ─── 변경 사항 안내 카드 ──────────────────────────────────────────────────────

function ChangeSummaryCard({ state }: { state: RecipeState }) {
  const { verdict } = state;
  if (!verdict) return null;

  const baseIngredients = state.correctedIngredients ?? state.extraction.ingredients;
  const changes = verdict.changes ?? [];

  // 모든 변경 사항을 '기존 재료 → 변경 결과' 형식으로 통합 (원본 순서 유지)
  const allItems = changes.flatMap((c) => {
    const from = baseIngredients.find((i) => i.id === c.ingredient_id)?.name;
    if (!from) return [];
    if (c.judgement === "substitute" && c.replacements.length > 0) {
      return [{ from, toParts: c.replacements.map((r) => r.name) }];
    }
    if (c.judgement === "optional") {
      return [{ from, toParts: ["생략"] }];
    }
    if (c.judgement === "method_change") {
      return [{ from, toParts: ["조리법 변경"] }];
    }
    return [];
  });

  if (allItems.length === 0) return null;

  return (
    <div className="rounded-lg px-4 py-3 flex flex-wrap bg-bg-layer-default items-center gap-2">
      <span className="type-caption text-fg-neutral-secondary shrink-0">바꾼 재료</span>
      <div className="flex flex-wrap gap-1 max-w-full flex-[0_0_auto]">
        {allItems.map((item, i) => (
          <span
            key={i}
            className="inline-flex max-w-full min-w-0 flex-wrap items-baseline gap-x-1 bg-bg-brand-weak rounded-sm px-2 py-1"
          >
            <span className="type-caption-strong text-fg-neutral-primary">{item.from}</span>
            <span className="type-caption-strong text-fg-neutral-tertiary">→</span>
            {item.toParts.map((part, j) => (
              <Fragment key={j}>
                {j > 0 && <span className="type-caption-strong text-fg-neutral-tertiary">+</span>}
                <span className="type-caption-strong text-fg-neutral-primary">{part}</span>
              </Fragment>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Recipe card display (also the PNG export target) ────────────────────────

function RecipeCardDisplay({
  state,
  exportRef,
  mode,
}: {
  state: RecipeState;
  exportRef?: React.RefObject<HTMLDivElement>;
  mode: "original" | "personalized";
}) {
  const { extraction, verdict } = state;
  const showPersonalized = mode === "personalized" && !!verdict;

  const title = extraction.title ?? "나만의 레시피";
  // 클라이언트에서 직접 계산 — 캐시된 extraction.emoji가 구버전 패턴으로 생성된 경우 보정
  const dishEmoji = getDishEmoji(title, extraction.cooking_method ?? null, extraction.emoji ?? null);
  const cookTime = extraction.cook_time;
  const serving = extraction.serving_size;

  // 기본 레시피 기준: 사용자가 편집한 재료(correctedIngredients) → 없으면 원본 extraction
  const baseIngredients = state.correctedIngredients ?? extraction.ingredients;

  const rawIngredients: FinalIngredient[] = showPersonalized
    ? verdict!.final_ingredients
    : baseIngredients.map((i) => ({
      name: i.name,
      amount: i.amount,
      suggested_amount: i.suggested_amount,
      category: i.category,
      emoji: i.emoji,
      is_key_ingredient: i.is_key_ingredient,
    }));

  // 주재료 결정: 원본·맞춤 모두 canonical 기준으로 통일
  // 맞춤 탭은 patchVerdictWithCanonical이 이미 is_key_ingredient를 보정함
  const keyIngredients: FinalIngredient[] = showPersonalized
    ? getKeyIngredientsForPersonalized(rawIngredients)
    : getKeyIngredientsForOriginal(baseIngredients, state.canonicalKeyIngredientIds);
  const keyNames = new Set(keyIngredients.map((i) => i.name));
  const otherIngredients = rawIngredients.filter((i) => !keyNames.has(i.name));

  const steps = removeIngredientAmounts(
    showPersonalized ? verdict!.final_steps : extraction.steps,
    rawIngredients,
  );
  const tips = selectCookingTips(showPersonalized ? verdict!.tips : extraction.source_tips);
  const notes = showPersonalized ? verdict!.warnings : extraction.warnings;


  return (
    <div
      ref={exportRef as React.RefObject<HTMLDivElement>}
      className="rounded-xl overflow-hidden bg-bg-layer-default"
      style={{
        fontFamily:
          "var(--font-sans), 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif",
      }}
    >
      {/* 01. 요리 소개 */}
      <div className="p-4 border-b border-stroke-neutral-muted">
        <div className="flex items-center gap-4">
          <span className="text-4xl leading-none shrink-0">{dishEmoji}</span>
          <div className="min-w-0">
            <h2 className="type-heading-1 text-fg-neutral-primary">{title}</h2>
            {(cookTime || serving) && (
              <div className="flex flex-wrap gap-3 mt-0.5">
                {cookTime && (
                  <span className="type-caption text-fg-neutral-tertiary flex items-center gap-1">
                    <Clock className="w-4 h-4 shrink-0" />
                    {cookTime}
                  </span>
                )}
                {serving && (
                  <span className="type-caption text-fg-neutral-tertiary flex items-center gap-1">
                    <User className="w-4 h-4 shrink-0" />
                    {serving}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 02. 재료 준비 */}
      <div className="p-4 border-b border-stroke-neutral-muted">
        <p className="type-caption-strong mb-2 text-fg-neutral-tertiary">
          재료
        </p>
        {keyIngredients.length > 0 ? (
          <div className="space-y-3">
            <div className="space-y-2">
              {getKeyIngredientRows(keyIngredients).map((row, rowIdx) => (
                <div
                  key={rowIdx}
                  className={cn(
                    row.length === 1 ? "flex" :
                      row.length === 2 ? "grid grid-cols-2 gap-2" :
                        "grid grid-cols-3 gap-1.5"
                  )}
                >
                  {row.map((ing, i) => (
                    <IngredientCard key={i} ing={ing} horizontal={row.length === 1} />
                  ))}
                </div>
              ))}
            </div>
            {otherIngredients.length > 0 && (
              <div className="grid grid-cols-2 px-2 gap-x-6 gap-y-1">
                {otherIngredients.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {ing.emoji && <span className="text-sm shrink-0">{ing.emoji}</span>}
                      <span className="type-recipe-ingredient text-fg-neutral-primary">{ing.name}</span>
                    </div>
                    <span className="type-caption shrink-0 tabular-nums text-fg-neutral-tertiary">
                      {formatIngredientAmount(ing.amount, ing.suggested_amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {rawIngredients.map((ing, i) => (
              <div key={i} className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  {ing.emoji && <span className="text-sm shrink-0">{ing.emoji}</span>}
                  <span className="type-label text-fg-neutral-primary">{ing.name}</span>
                </div>
                <span className="type-caption shrink-0 tabular-nums text-fg-neutral-secondary">
                  {formatIngredientAmount(ing.amount, ing.suggested_amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 03. 조리 순서 */}
      <div className="p-4 border-b border-stroke-neutral-muted">
        <p className="type-caption-strong mb-2 text-fg-neutral-tertiary">
          조리 방법
        </p>
        <ol className="space-y-1.5">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-1.5 type-recipe-body">
              <span className="shrink-0 w-4 h-4 rounded-full bg-bg-neutral-muted text-fg-neutral-tertiary type-caption-strong flex items-center justify-center my-0.5">
                {i + 1}
              </span>
              <span className="text-fg-neutral-primary">
                {(() => { const s = normalizeUnitDisplay(step); return s.endsWith(".") ? s : `${s}.`; })()}
              </span>
            </li>
          ))}
        </ol>
      </div>


      {/* 05. 팁 (tips만) */}
      {tips.length > 0 && (
        <div className="px-4 pt-4 pb-0">
          <p className="type-caption-strong mb-2 text-fg-neutral-tertiary">
            팁
          </p>
          <div className="space-y-1">
            {tips.map((tip, i) => (
              <p key={i} className="type-caption text-fg-neutral-primary">
                - {tip}
              </p>
            ))}
          </div>
        </div>
      )}

      {notes?.length > 0 && (
        <div className="px-4 pt-4 pb-0">
          <p className="type-caption-strong mb-2 text-fg-neutral-tertiary">참고 사항</p>
          <div className="space-y-1">
            {notes.map((note, i) => (
              <p key={i} className="type-caption text-fg-neutral-primary">· {note}</p>
            ))}
          </div>
        </div>
      )}

      {/* 06. 하단 정보 */}
      <div className="p-4 flex items-center justify-between">
        {extraction.source ? (
          <p className="type-caption truncate pr-4 text-fg-neutral-tertiary">
            출처 {extraction.source}
          </p>
        ) : (
          <span />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/bappit.svg" alt="bappit" width={50} height={12} className="shrink-0" />
      </div>
    </div>
  );
}

// ─── 브라우저 감지 유틸리티 ───────────────────────────────────────────────────

function getBrowserType(): string {
  if (typeof navigator === "undefined") return "unknown";
  const ua = navigator.userAgent;
  if (/KAKAOTALK/i.test(ua)) return "kakao";
  if (/NAVER\(/.test(ua)) return "naver";
  if (/Instagram/i.test(ua)) return "instagram";
  if (/Line/i.test(ua)) return "line";
  if (/FB_IAB|FBIOS/i.test(ua)) return "facebook";
  if (/SamsungBrowser/i.test(ua)) return "samsung";
  if (/Edge|Edg\//i.test(ua)) return "edge";
  if (/Firefox/i.test(ua)) return "firefox";
  if (/Chrome/i.test(ua) && !/Chromium/i.test(ua)) return "chrome";
  if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) return "safari";
  return "unknown";
}

function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /KAKAOTALK|NAVER\(|Instagram|Line|FB_IAB|FBIOS/i.test(ua);
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function RecipeCardMainPage({ recipeId }: { recipeId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cardRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RecipeState | null>(null);
  const [bottomClearance, setBottomClearance] = useState(160);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // URL ?tab= 파라미터로 진입 탭 결정 (없으면 original 기본값)
  const initialTab: "original" | "personalized" =
    searchParams.get("tab") === "personalized" ? "personalized" : "original";
  const [activeTab, setActiveTab] = useState<"original" | "personalized">(initialTab);

  // URL ?from= 파라미터로 진입 경로 결정 (없으면 generation 기본값)
  const entrySource: "generation" | "recipe_book" =
    searchParams.get("from") === "recipe_book" ? "recipe_book" : "generation";

  // verdictSource === "personalized"일 때만 탭 노출 (기존 레시피대로 정리하기 경로는 탭 없음)
  const showTabs = state?.verdictSource === "personalized";
  const mode: "original" | "personalized" = showTabs ? activeTab : "original";

  useEffect(() => {
    const loaded = loadRecipe(recipeId);
    if (!loaded) {
      toast.error("저장된 조리 순서를 확인할 수 없어요. 레시피를 다시 입력해 주세요.", { id: "recipe-reanalysis" });
      router.replace("/");
      return;
    }
    setState(loaded);
    trackEvent("Recipe Card Viewed", {
      recipe_id: recipeId,
      recipe_type: loaded.verdict ? "personalized" : "original",
      entry_source: entrySource,
      journey_id: loaded.journeyId,
      input_type: loaded.inputType ?? "image",
      applied_replacement_count: loaded.verdict?.changes?.length ?? 0,
    });
  }, [recipeId, router, entrySource]);

  useEffect(() => {
    const cta = ctaRef.current;
    if (!cta) return;
    const updateClearance = () => {
      const viewport = window.visualViewport;
      const keyboardInset = viewport
        ? Math.max(0, window.innerHeight - viewport.offsetTop - viewport.height)
        : 0;
      setBottomClearance(Math.max(100, Math.ceil(cta.getBoundingClientRect().height) + 24 + keyboardInset));
    };
    const observer = new ResizeObserver(updateClearance);
    observer.observe(cta);
    window.visualViewport?.addEventListener("resize", updateClearance);
    updateClearance();
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", updateClearance);
    };
  }, []);

  function handleTabChange(tab: "original" | "personalized") {
    setActiveTab(tab);
    trackEvent("Recipe Tab Switched", { to: tab, recipe_id: recipeId });
  }

  function handleRestart() {
    // 이벤트에 필요한 값을 초기화 전에 먼저 확보
    trackEvent("Recipe Restarted", {
      source: "recipe_card_sub_action",
      recipe_type: mode,
      recipe_id: recipeId,
      result_id: state?.verdictId ?? null,
      journey_id: state?.journeyId,
      input_type: state?.inputType ?? "image",
    });
    router.push("/");
  }

  async function handleExport() {
    if (!cardRef.current || isExporting) return;

    const recipeType = showTabs && activeTab === "personalized" ? "personalized" : "original";
    trackEvent("Recipe Export Requested", {
      recipe_type: recipeType,
      recipe_id: recipeId,
      input_type: state?.inputType ?? "image",
      journey_id: state?.journeyId,
      browser_type: getBrowserType(),
      is_in_app_browser: isInAppBrowser(),
    });

    setIsExporting(true);
    setExportError(null);

    const TARGET_W = 1080;

    try {
      const { toPng } = await import("html-to-image");
      const el = cardRef.current;

      // 카드의 현재 CSS 너비를 기준으로 1080px 출력에 맞는 pixelRatio 계산
      const cssWidth = el.getBoundingClientRect().width;
      const pixelRatio = TARGET_W / cssWidth;

      // truncate → 줄바꿈 허용 (computed style 반영됨)
      el.classList.add("exporting");
      // foreignObject 렌더링 시 너비가 달라져 텍스트 줄바꿈이 변하는 문제 방지
      // 화면과 동일한 너비를 명시적으로 고정해 조리 단계 간격을 일관되게 유지
      el.style.width = `${cssWidth}px`;
      let fullDataUrl: string;
      try {
        fullDataUrl = await toPng(el, {
          pixelRatio,
          backgroundColor: "#FFFFFF",
          cacheBust: true,
        });
      } finally {
        el.style.width = "";
        el.classList.remove("exporting");
      }

      const img = new Image();
      img.src = fullDataUrl;
      await new Promise<void>((resolve) => { img.onload = () => resolve(); });

      // iOS Photos에서 상태바+내비게이션바(≈103pt)가 이미지 상단을 오버레이하여
      // 제목이 가려지는 문제를 방지하기 위해 상단에 여백 추가
      const TOP_PADDING = 200;

      // 아이폰 세로 화면 비율(9:19.5)에 맞춘 최소 높이 설정
      // 콘텐츠가 짧으면 흰 배경으로 채우고, 길면 그대로 확장 (단일 이미지 유지)
      const MIN_H = Math.round(TARGET_W * 19.5 / 9); // 2340px
      const canvas = document.createElement("canvas");
      canvas.width = TARGET_W;
      canvas.height = Math.max(img.height + TOP_PADDING, MIN_H);
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, TOP_PADDING);
      const pages = [canvas.toDataURL("image/png")];

      const baseTitle = state?.extraction.title ?? "recipe";
      const safeName = baseTitle.replace(/\s+/g, "_");
      const makeFilename = (i: number) =>
        `${safeName}_레시피${pages.length > 1 ? `_${i + 1}` : ""}.png`;

      // iOS Safari: 공유 시트로 저장 (단일 페이지)
      // macOS·Windows·Android: 공유 API가 있어도 직접 다운로드 우선
      if (isIOSWeb() && pages.length === 1 && navigator.share) {
        try {
          const blob = await (await fetch(pages[0])).blob();
          const file = new File([blob], makeFilename(0), { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: `${baseTitle} 레시피` });
            trackEvent("Recipe Exported", {
              export_method: "share",
              recipe_type: recipeType,
              recipe_id: recipeId,
              entry_source: entrySource,
              journey_id: state?.journeyId,
              input_type: state?.inputType ?? "image",
              pages: 1,
              browser_type: getBrowserType(),
              is_in_app_browser: isInAppBrowser(),
            });
            return;
          }
        } catch (shareErr) {
          // 사용자가 공유 취소 → 다운로드 없이 종료
          if (shareErr instanceof DOMException && shareErr.name === "AbortError") {
            setIsExporting(false);
            return;
          }
          // share 실패(기능 미지원 등) → 다운로드로 대체
        }
      }

      // 데스크톱(macOS·Windows), Android, iOS share 대체: Blob 직접 다운로드
      for (let i = 0; i < pages.length; i++) {
        const blob = await (await fetch(pages[i])).blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = makeFilename(i);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        if (i < pages.length - 1) await new Promise((r) => setTimeout(r, 400));
      }

      // 브라우저는 실제 저장 완료를 콜백으로 알리지 않으므로 다운로드 요청 완료 시점에 안내
      toast.success("레시피 이미지를 저장했어요.", {
        id: "recipe-export-success",
        duration: 2000,
      });

      // 브라우저가 실제 저장 완료를 콜백으로 알리지 않으므로 다운로드 요청 완료로 집계
      trackEvent("Recipe Exported", {
        export_method: "download",
        recipe_type: recipeType,
        recipe_id: recipeId,
        entry_source: entrySource,
        journey_id: state?.journeyId,
        input_type: state?.inputType ?? "image",
        pages: pages.length,
        browser_type: getBrowserType(),
        is_in_app_browser: isInAppBrowser(),
      });
    } catch {
      setExportError("이미지를 저장하지 못했어요. 다시 시도해 주세요.");
      trackEvent("Recipe Export Failed", {
        error_type: "image_generation_failed",
        failure_stage: "image_generation",
        recipe_type: recipeType,
        recipe_id: recipeId,
        entry_source: entrySource,
        journey_id: state?.journeyId,
        input_type: state?.inputType ?? "image",
        browser_type: getBrowserType(),
        is_in_app_browser: isInAppBrowser(),
        export_method: isIOSWeb() ? "share" : "download",
      });
    } finally {
      setIsExporting(false);
    }
  }

  if (!state) {
    return (
      <div className="min-h-dvh sm:min-h-full flex items-center justify-center">
        <Spinner className="size-6 text-fg-neutral-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh sm:min-h-full flex flex-col bg-bg-brand-weak">
      {/* Header */}
      <div className="sticky top-0 z-20 px-page-x py-4 pt-[calc(1rem+env(safe-area-inset-top))] flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="text-fg-neutral-secondary hover:text-fg-neutral-primary transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="type-heading-3 flex-1 truncate">
          레시피 카드
        </h1>
      </div>

      <div className="flex-1 w-full px-page-x pb-5" style={{ paddingBottom: bottomClearance }}>
        {exportError && (
          <div className="mb-3 p-3.5 rounded-lg bg-bg-critical-weak border border-transparent">
            <p className="type-caption text-fg-critical-contrast">{exportError}</p>
          </div>
        )}

        {/* 탭 선택 (맞춤 레시피 생성 시에만) */}
        {showTabs && (
          <div className="relative flex rounded-lg bg-bg-brand-weak-pressed p-1 mb-3">
            {/* 슬라이딩 thumb */}
            <span
              aria-hidden
              className={cn(
                "pointer-events-none absolute top-1 bottom-1 left-1",
                "w-[calc(50%-4px)] rounded-md bg-bg-layer-default",
                "transition-transform duration-200 ease-in-out",
                activeTab === "personalized" && "translate-x-full"
              )}
            />
            <button
              onClick={() => handleTabChange("original")}
              className={cn(
                "relative z-10 flex-1 py-1.5 type-label text-center transition-colors duration-200",
                activeTab === "original" ? "text-fg-neutral-primary" : "text-fg-neutral-tertiary"
              )}
            >
              기존 레시피
            </button>
            <button
              onClick={() => handleTabChange("personalized")}
              className={cn(
                "relative z-10 flex-1 py-1.5 type-label text-center transition-colors duration-200",
                activeTab === "personalized" ? "text-fg-neutral-primary" : "text-fg-neutral-tertiary"
              )}
            >
              맞춤 레시피
            </button>
          </div>
        )}

        {/* 변경 사항 안내 카드: 맞춤 레시피 탭에서만 표시, 이미지 저장 대상 제외 */}
        {mode === "personalized" && (
          <div className="mb-3">
            <ChangeSummaryCard state={state} />
          </div>
        )}

        <div className="rounded-xl shadow-recipe-card">
          <RecipeCardDisplay
            state={state}
            exportRef={cardRef as React.RefObject<HTMLDivElement>}
            mode={mode}
          />
        </div>

        <RecipeFeedback
          key={recipeId}
          recipeId={recipeId}
          resultId={state.verdictId}
          recipeType={mode}
          inputType={state.inputType}
          hasSubstitutes={
            (state.verdict?.changes ?? []).some((c) => c.judgement === "substitute")
          }
        />

      </div>

      {/* Sticky CTAs */}
      <div ref={ctaRef} className="fixed sm:sticky bottom-0 left-1/2 sm:left-auto -translate-x-1/2 sm:translate-x-0 w-full bg-bg-brand-weak shadow-bottom px-page-x pt-3.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-1">
          <Button
            variant="brand"
            size="lg"
            className="w-full"
            onClick={handleExport}
            loading={isExporting}
            loadingText="이미지 저장 중…"
          >
            <Download className="w-4 h-4" />
            이미지 저장하기
          </Button>
          <Button
            variant="ghost"
            size="md"
            className="w-full text-fg-neutral-tertiary"
            onClick={handleRestart}
          >
            다른 레시피도 정리하기
          </Button>
        </div>
      </div>
    </div>
  );
}
