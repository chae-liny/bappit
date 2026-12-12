"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, Check, Pencil, X, Plus, Minus,
  ArrowLeftRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadRecipe, saveRecipe } from "@/lib/recipe-store";
import { Ingredient, ReplacementStatus, RecipeState, VerdictResult } from "@/lib/types";
import { trackEvent } from "@/lib/amplitude";
import { cn } from "@/lib/utils";
import { getInlineVerdict, getInlineVerdictFromIngredient, InlineVerdict } from "@/lib/dummy-data";
import { toast } from "sonner";

const toLines = (text: string) => text.replace(/\s*\n\s*/g, " ").trim();

// ── 대체재 필터링 헬퍼 ─────────────────────────────────────────────────────────

function normalizeIngName(name: string): string {
  return name.trim().replace(/\s+/g, "").toLowerCase();
}

// 두 재료명이 같은 재료인지 확인 (부분 문자열 포함으로 표기 차이 허용)
function isSameIngredient(a: string, b: string): boolean {
  const na = normalizeIngName(a);
  const nb = normalizeIngName(b);
  return na === nb || na.includes(nb) || nb.includes(na);
}

// 현재 제외 상태를 고려하여 순환 대체·제외 재료 추천을 걸러낸 verdict 반환
function getFilteredVerdict(
  ing: Ingredient,
  excludedIds: string[],
  allIngredients: Ingredient[]
): InlineVerdict | null {
  const verdict = getInlineVerdictFromIngredient(ing) ?? getInlineVerdict(ing.id);
  if (!verdict) return null;
  if (verdict.judgement !== "substitute" || verdict.replacements.length === 0) return verdict;

  // 현재 제외된 재료 이름 목록 (본인 제외)
  const excludedNames = allIngredients
    .filter((i) => excludedIds.includes(i.id) && i.id !== ing.id)
    .map((i) => i.name);

  const validReplacements = verdict.replacements.filter(
    (r) => !excludedNames.some((en) => isSameIngredient(en, r.name))
  );

  if (validReplacements.length === verdict.replacements.length) return verdict;

  if (validReplacements.length > 0) {
    return { ...verdict, replacements: validReplacements };
  }

  // 모든 대체재가 제외됨 → uncertain으로 변환
  return {
    ...verdict,
    judgement: "uncertain" as const,
    replacements: [],
    reason: "추천한 대체 재료도 현재 없어요.",
  };
}

// ── 대체 판정 단계 (새 정책) ──────────────────────────────────────────────────

type IngredientDisplayState =
  | "not_excluded"
  | "essential_missing"
  | "optional"
  | "method_change"
  | "uncertain"
  | "substitute_unconfirmed"
  | "substitute_have"
  | "optional_fallback"       // 없어요 → can_omit: true
  | "method_change_fallback"  // 없어요 → !can_omit + method_change_fallback
  | "failed";                 // 없어요 → 대체재 부족

function getFallbackState(ing: Ingredient): IngredientDisplayState {
  const si = ing.substitute_info;
  if (si?.can_omit) return "optional_fallback";
  if (si?.method_change_fallback) return "method_change_fallback";
  return "failed";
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
    // getFilteredVerdict가 모든 대체재를 필터링한 경우 → 대체 불가 fallback
    if (ing.substitute_info?.judgement === "substitute") return getFallbackState(ing);
    return "uncertain";
  }

  if (fv.judgement === "substitute") {
    if (fv.replacements.length === 0) return getFallbackState(ing);
    const status = replStatus[ing.id];
    if (!status || status === "unconfirmed") return "substitute_unconfirmed";
    if (status === "have") return "substitute_have";
    if (status === "dont_have") return getFallbackState(ing);
  }

  return "uncertain";
}

// 한국어 목적격 조사 (을/를)
function eulReul(name: string): string {
  const code = name.charCodeAt(name.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0 ? "을" : "를";
  return "를";
}

// 한국어 방향격 조사 (으로/로)
function uroRo(name: string): string {
  const last = name.trimEnd();
  const code = last.charCodeAt(last.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const j = (code - 0xac00) % 28;
    return j === 0 || j === 8 ? "로" : "으로";
  }
  return "으로";
}

// 한국어 주격 조사 (이/가)
function iGa(name: string): string {
  const code = name.charCodeAt(name.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0 ? "이" : "가";
  return "이";
}

function unresolvedMessage(ingName: string): string {
  const p = eulReul(ingName);
  return `${ingName}${p} 대신할 재료를 찾지 못했어요.\n이 레시피는 ${ingName}${p} 준비한 뒤 만들어 보세요.`;
}

export default function RecipeIngredientPage({ recipeId }: { recipeId: string }) {
  const router = useRouter();

  const [state, setState] = useState<RecipeState | null>(null);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [excluded, setExcluded] = useState<string[]>([]);
  // Edit mode
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", amount: "" });
  const [addForm, setAddForm] = useState({ name: "", amount: "" });
  const [addingNew, setAddingNew] = useState(false);

  // Original image fullscreen
  const [showOriginal, setShowOriginal] = useState(false);

  // 대체재 보유 여부
  const [replacementStatus, setReplacementStatus] = useState<Record<string, ReplacementStatus>>({});

  // 맞춤 레시피 생성 로딩
  const [isPersonalizing, setIsPersonalizing] = useState(false);

  // ── Load ──

  useEffect(() => {
    const loaded = loadRecipe(recipeId);
    if (!loaded) { router.replace("/"); return; }
    setState(loaded);
    const rawIngredients = loaded.correctedIngredients ?? loaded.extraction.ingredients;
    // 필수 재료 상단 정렬 — 원본 순서(ID 숫자) 기준 stable sort, 한 번만 적용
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
    trackEvent("Ingredient Review Viewed", {
      ingredient_count: loaded.extraction.ingredients.length,
      recipe_id: recipeId,
    });
  }, [recipeId, router]);

  const persist = useCallback((patch: Partial<RecipeState>) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...patch };
      saveRecipe(next);
      return next;
    });
  }, []);

  // ── Edit mode ──

  function toggleEditMode() {
    if (isEditMode) {
      if (editingId) commitEdit();
      else if (addingNew) {
        if (addForm.name.trim()) commitAdd();
        else setAddingNew(false);
      }
    }
    setIsEditMode((p) => !p);
  }

  function startEdit(ing: Ingredient) {
    setEditingId(ing.id);
    setEditForm({ name: ing.name, amount: ing.amount ?? "" });
  }

  function commitEdit() {
    if (!editingId) return;
    const original = ingredients.find((i) => i.id === editingId);
    const newName = editForm.name.trim() || (original?.name ?? "");
    const nameChanged = original?.name !== newName;
    const updated = ingredients.map((i) =>
      i.id === editingId
        ? {
          ...i,
          name: newName,
          amount: editForm.amount.trim() || null,
          ...(nameChanged ? { importance: undefined, importance_reason: undefined } : {}),
        }
        : i
    );
    setIngredients(updated);
    if (nameChanged) {
      // 이름이 바뀌면 이전 판정·대체재 상태 무효화
      setExcluded((prev) => prev.filter((id) => id !== editingId));
      clearReplacementStatusFor(editingId);
    }
    setEditingId(null);
    trackEvent("Ingredients Edited", { edit_type: "modify", recipe_id: recipeId });
  }

  function deleteIngredient(id: string) {
    setIngredients((prev) => prev.filter((i) => i.id !== id));
    setExcluded((prev) => prev.filter((e) => e !== id));
    clearReplacementStatusFor(id);
    trackEvent("Ingredients Edited", { edit_type: "delete", recipe_id: recipeId });
  }

  function commitAdd() {
    const name = addForm.name.trim();
    if (!name) return;
    setIngredients((prev) => [
      ...prev,
      { id: `custom_${crypto.randomUUID().slice(0, 8)}`, name, amount: addForm.amount.trim() || null },
    ]);
    setAddForm({ name: "", amount: "" });
    setAddingNew(false);
    trackEvent("Ingredients Edited", { edit_type: "add", recipe_id: recipeId });
  }

  // ── 대체재 상태 초기화 ──

  function clearReplacementStatusFor(ingredientId: string) {
    setReplacementStatus((prev) => {
      const next = { ...prev };
      delete next[ingredientId];
      return next;
    });
  }

  // ── 토글 ──

  function toggleExcluded(id: string) {
    if (isEditMode) return;
    if (excluded.includes(id)) {
      clearReplacementStatusFor(id);
      setExcluded((prev) => prev.filter((e) => e !== id));
    } else {
      // 새로 제외: 이 재료를 대체재로 사용하려던 다른 제외 재료의 확인 상태 무효화
      const newlyExcluded = ingredients.find((i) => i.id === id);
      if (newlyExcluded) {
        setReplacementStatus((prev) => {
          const next = { ...prev };
          for (const excId of excluded) {
            const excIng = ingredients.find((i) => i.id === excId);
            const reps = excIng?.substitute_info?.replacements ?? [];
            if (reps.some((r) => isSameIngredient(r.name, newlyExcluded.name))) {
              delete next[excId];
            }
          }
          return next;
        });
      }
      setExcluded((prev) => [...prev, id]);
    }
  }

  function setReplStatus(ingId: string, s: ReplacementStatus) {
    setReplacementStatus((prev) => ({ ...prev, [ingId]: s }));
  }

  // ── CTA 계산 ──

  const hasExcludedEssential = ingredients.some(
    (i) => excluded.includes(i.id) && i.importance === "essential"
  );

  // CTA 계산 (새 정책)
  let showPersonalized = false;
  let personalizedDisabled = false;
  let ctaHint: string | null = null;
  let unconfirmedCount = 0;

  if (excluded.length > 0) {
    let hasUnresolvable = false;
    let hasUnconfirmed = false;
    let hasUncertain = false;

    for (const ing of ingredients.filter((i) => excluded.includes(i.id))) {
      const ds = getDisplayState(ing, excluded, ingredients, replacementStatus);
      if (ds === "essential_missing" || ds === "failed") {
        hasUnresolvable = true;
      } else if (ds === "substitute_unconfirmed") {
        hasUnconfirmed = true;
        unconfirmedCount++;
      } else if (ds === "uncertain") {
        hasUncertain = true;
      }
    }

    if (hasUnresolvable) {
      showPersonalized = false;
      ctaHint = "지금 재료로는 만들기 어려워요.\n레시피를 먼저 정리해 두고, 재료를 준비한 뒤 만들어 보세요.";
    } else if (hasUnconfirmed) {
      showPersonalized = true;
      personalizedDisabled = true;
      ctaHint = unconfirmedCount > 0 ? `확인할 대체 재료가 ${unconfirmedCount}개 남았어요.` : null;
    } else if (hasUncertain) {
      showPersonalized = true;
      personalizedDisabled = true;
    } else {
      showPersonalized = true;
      // 3순위: 변경 사항 요약 캡션
      const substituteItems: { ingName: string; repName: string }[] = [];
      const omitItems: string[] = [];
      const methodItems: string[] = [];
      for (const ing of ingredients.filter((i) => excluded.includes(i.id))) {
        const ds = getDisplayState(ing, excluded, ingredients, replacementStatus);
        if (ds === "substitute_have") {
          const fv = getFilteredVerdict(ing, excluded, ingredients);
          substituteItems.push({ ingName: ing.name, repName: fv?.replacements[0]?.name ?? "" });
        } else if (ds === "optional" || ds === "optional_fallback") {
          omitItems.push(ing.name);
        } else if (ds === "method_change" || ds === "method_change_fallback") {
          methodItems.push(ing.name);
        }
      }
      const totalChanges = substituteItems.length + omitItems.length + methodItems.length;
      if (totalChanges === 1) {
        if (substituteItems.length === 1) {
          const { ingName, repName } = substituteItems[0];
          const repDisplay = repName.split("+").map((n) => n.trim()).join(" + ");
          ctaHint = `${ingName}${eulReul(ingName)} ${repDisplay}${uroRo(repDisplay)} 대체해요.`;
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
          .map((i) => ({ name: i.name, amount: i.amount, category: i.category, emoji: i.emoji ?? null })),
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
    trackEvent("Basic Recipe Saved", { recipe_id: recipeId, excluded_count: excluded.length });
    router.push(`/recipe/${recipeId}/card?tab=original`);
  }

  async function goPersonalized() {
    if (personalizedDisabled || !showPersonalized || isPersonalizing) return;
    setIsPersonalizing(true);

    try {
      const res = await fetch("/api/verdict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          excludedIds: excluded,
          ingredients,
          steps: state?.extraction.steps ?? [],
          title: state?.extraction.title ?? "",
          replacementStatus,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const errorCode = body.error ?? "verdict_failed";
        let errorMsg = "레시피를 정리하지 못했어요. 다시 시도해 주세요.";
        if (errorCode === "quota_exceeded") {
          errorMsg = "무료 사용 한도를 초과했어요. 잠시 후 다시 시도해 주세요.";
        }
        toast.error(errorMsg);
        return;
      }

      const verdict = await res.json();

      const verdictId = crypto.randomUUID();
      persist({ excluded, verdict, verdictId, replacementStatus, correctedIngredients: ingredients, verdictSource: "personalized" });

      const substituted = verdict.changes.filter((c: { judgement: string }) => c.judgement === "substitute").length;
      const omitted = verdict.changes.filter((c: { judgement: string }) => c.judgement === "optional").length;
      const methodChanged = verdict.changes.filter((c: { judgement: string }) => c.judgement === "method_change").length;
      trackEvent("Recipe Personalized", {
        excluded_count: excluded.length,
        substituted_count: substituted,
        omitted_count: omitted,
        method_changed_count: methodChanged,
        recipe_id: recipeId,
      });
      router.push(`/recipe/${recipeId}/card?tab=personalized`);
    } finally {
      setIsPersonalizing(false);
    }
  }

  // ── 렌더 ──

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Original image fullscreen overlay */}
      {showOriginal && state.imageDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-black flex items-center justify-center"
          onClick={() => setShowOriginal(false)}
        >
          <button
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-colors"
            onClick={(e) => { e.stopPropagation(); setShowOriginal(false); }}
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.imageDataUrl} alt="원본 레시피" className="max-w-full max-h-full object-contain" />
        </div>
      )}

      {/* Header */}
      <div className="sticky top-0 z-10 bg-muted border-b border-border px-5 py-4 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="text-secondary-text hover:text-foreground transition-colors"
          aria-label="뒤로"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="type-heading-3 truncate flex-1">재료 확인</h1>
      </div>

      <div className="flex-1 max-w-content-max mx-auto w-full pb-40 bg-muted">
        <div className="px-5 pt-5 space-y-5">

          {/* 불러온 레시피 */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-surface mb-8">
            <div className="min-w-0">
              <p className="type-caption text-secondary-text">레시피</p>
              <p className="type-label truncate">{state.extraction.title ?? "레시피"}</p>
            </div>
            <button
              onClick={() => setShowOriginal(true)}
              className="shrink-0 type-caption-strong text-secondary-text hover:text-foreground transition-colors"
            >
              이미지 보기
            </button>
          </div>

          {/* 안내 문구 */}
          <div className="!mt-0 mb-0">
            <h2 className="type-heading-2 text-foreground">
              나에게 없는 재료를 눌러보세요.
            </h2>
            <p className="mt-2 type-body-2 text-secondary-text">
              없는 재료를 누르면 대체 방법과 생략 가능 여부를 알려드려요.<br />기존 레시피 그대로 정리할 수도 있어요.
            </p>
          </div>

          {/* 재료 목록 */}
          <div className="!mt-0">
            <div className="flex items-center justify-end mb-4">
              <button
                onClick={toggleEditMode}
                className="px-4 type-caption-strong text-secondary-text hover:text-foreground transition-colors"
              >
                {isEditMode ? "완료" : "편집"}
              </button>
            </div>

            <div className="space-y-2">
              {ingredients.map((ing) => {
                const isExcluded = excluded.includes(ing.id);
                const isEditing = editingId === ing.id;
                const isEssential = ing.importance === "essential";

                return (
                  <div
                    key={ing.id}
                    id={`ing-${ing.id}`}
                    className="rounded-xl overflow-hidden bg-background"
                  >
                    {isEditing ? (
                      <div className="p-3 flex gap-2">
                        <Input
                          value={editForm.name}
                          onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                          placeholder="재료명"
                          className="h-8 text-sm"
                          autoFocus
                          onKeyDown={(e) => e.key === "Enter" && commitEdit()}
                        />
                        <Input
                          value={editForm.amount}
                          onChange={(e) => setEditForm((p) => ({ ...p, amount: e.target.value }))}
                          placeholder="수량"
                          className="h-8 text-sm w-20 shrink-0"
                        />
                        <button onClick={commitEdit} className="p-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/85">
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => setEditingId(null)} className="p-1.5 rounded-md bg-secondary hover:bg-border">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        {/* 재료 행 */}
                        <div
                          className={cn(
                            "pt-3 px-3 flex items-center gap-3",
                            isExcluded ? "pb-1" : "pb-3",
                            !isEditMode && "cursor-pointer active:bg-muted/30 transition-colors"
                          )}
                          onClick={() => !isEditMode && toggleExcluded(ing.id)}
                          role={!isEditMode ? "button" : undefined}
                        >
                          {(() => {
                            if (!isExcluded) {
                              return (
                                <div aria-label="재료 유지" className="shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center transition-colors">
                                  <Check className="w-3.5 h-3.5" strokeWidth={3} />
                                </div>
                              );
                            }
                            return (
                              <div aria-label="재료 제외" className="shrink-0 w-7 h-7 rounded-full bg-surface text-secondary-text flex items-center justify-center transition-colors">
                                <Minus className="w-3.5 h-3.5" strokeWidth={3} />
                              </div>
                            );
                          })()}

                          <div className="flex-1 min-w-0">
                            <span className="type-heading-3">{ing.name}</span>
                            {ing.amount && (
                              <span className="ml-1.5 type-body-2 text-secondary-text">{ing.amount}</span>
                            )}
                          </div>

                          {isEssential && !isEditMode && (
                            isExcluded
                              ? <span className="shrink-0 whitespace-nowrap type-caption-strong text-verdict-essential-fg bg-verdict-essential-bg px-2.5 py-0.5 rounded-full">필수 재료 부족</span>
                              : <span className="shrink-0 whitespace-nowrap type-caption-strong text-secondary-text bg-surface px-2.5 py-0.5 rounded-full">필수</span>
                          )}
                          {isExcluded && !isEssential && !isEditMode && (() => {
                            const ds = getDisplayState(ing, excluded, ingredients, replacementStatus);
                            if (ds === "method_change" || ds === "method_change_fallback") return (
                              <span className="shrink-0 whitespace-nowrap type-caption-strong text-verdict-method-fg bg-verdict-method-bg px-2.5 py-0.5 rounded-full">조리법 변경</span>
                            );
                            if (ds === "substitute_unconfirmed") return (
                              <span className="shrink-0 whitespace-nowrap type-caption-strong text-verdict-substitute-fg bg-verdict-substitute-bg px-2.5 py-0.5 rounded-full">대체 가능</span>
                            );
                            if (ds === "substitute_have") return (
                              <span className="shrink-0 whitespace-nowrap type-caption-strong text-verdict-optional-fg bg-verdict-optional-bg px-2.5 py-0.5 rounded-full">대체 완료</span>
                            );
                            if (ds === "optional" || ds === "optional_fallback") return (
                              <span className="shrink-0 whitespace-nowrap type-caption-strong text-verdict-optional-fg bg-verdict-optional-bg px-2.5 py-0.5 rounded-full">없어도 무방</span>
                            );
                            if (ds === "failed") return (
                              <span className="shrink-0 whitespace-nowrap type-caption-strong text-verdict-essential-fg bg-verdict-essential-bg px-2.5 py-0.5 rounded-full">대체재 부족</span>
                            );
                            return null;
                          })()}

                          {isEditMode && (
                            <div
                              className="flex items-center gap-0.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button onClick={() => startEdit(ing)} className="p-1.5 text-secondary-text hover:text-foreground transition-colors">
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => deleteIngredient(ing.id)} className="p-1.5 text-secondary-text hover:text-destructive transition-colors">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* 필수 재료 제외: 인라인 경고 */}
                        {isExcluded && isEssential && ing.importance_reason && (
                          <p className="pb-3 pr-3 type-body-2 text-foreground whitespace-pre-line" style={{ paddingLeft: "52px", paddingTop: "4px" }}>
                            {toLines(ing.importance_reason)}
                          </p>
                        )}

                        {/* 비필수 재료 제외: 인라인 대체 판정 */}
                        {isExcluded && !isEssential && !isEditMode && (
                          <div>
                            <InlineVerdictSection
                              ing={ing}
                              displayState={getDisplayState(ing, excluded, ingredients, replacementStatus)}
                              filteredVerdict={getFilteredVerdict(ing, excluded, ingredients)}
                              replStatus={replacementStatus}
                              setReplStatus={setReplStatus}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}

              {isEditMode && (
                <div className="rounded-xl bg-background p-3">
                  {addingNew ? (
                    <div className="flex gap-2">
                      <Input
                        value={addForm.name}
                        onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))}
                        placeholder="재료명"
                        className="h-8 text-sm"
                        autoFocus
                        onKeyDown={(e) => e.key === "Enter" && commitAdd()}
                      />
                      <Input
                        value={addForm.amount}
                        onChange={(e) => setAddForm((p) => ({ ...p, amount: e.target.value }))}
                        placeholder="수량"
                        className="h-8 text-sm w-20 shrink-0"
                      />
                      <button onClick={commitAdd} className="p-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/85">
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => setAddingNew(false)} className="p-1.5 rounded-md bg-secondary hover:bg-border">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setAddingNew(true)}
                      className="flex items-center gap-1.5 type-caption text-secondary-text hover:text-foreground transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      재료 추가
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-content-max bg-muted border-t border-border p-4">
        <div className="space-y-2">
          {ctaHint && (
            unconfirmedCount > 0 ? (
              <button
                className="w-full type-caption text-secondary-text text-center whitespace-pre-line hover:text-foreground transition-colors"
                onClick={() => {
                  const firstId = ingredients
                    .filter((i) => excluded.includes(i.id))
                    .find((i) => getDisplayState(i, excluded, ingredients, replacementStatus) === "substitute_unconfirmed")
                    ?.id;
                  if (!firstId) return;
                  const el = document.getElementById(`ing-${firstId}`);
                  if (!el) return;
                  const top = el.getBoundingClientRect().top + window.scrollY - 81;
                  window.scrollTo({ top, behavior: "smooth" });
                }}
              >
                {ctaHint}
              </button>
            ) : (
              <p className="type-caption text-secondary-text text-center whitespace-pre-line">{ctaHint}</p>
            )
          )}
          {showPersonalized && (
            <Button
              variant="brand"
              size="lg"
              className="w-full font-semibold"
              disabled={personalizedDisabled || isEditMode || isPersonalizing}
              onClick={goPersonalized}
            >
              {isPersonalizing ? "정리 중…" : "내 재료에 맞춰 정리하기"}
            </Button>
          )}
          <Button
            variant={showPersonalized ? "outline" : "brand"}
            size="lg"
            className={cn("w-full", showPersonalized ? "bg-background" : "font-semibold")}
            disabled={isEditMode}
            onClick={goBasicRecipe}
          >
            기존 레시피대로 정리하기
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── 인라인 대체 판정 ─────────────────────────────────────────────────────────

function InlineVerdictSection({
  ing,
  displayState,
  filteredVerdict,
  replStatus,
  setReplStatus,
}: {
  ing: Ingredient;
  displayState: IngredientDisplayState;
  filteredVerdict: InlineVerdict | null;
  replStatus: Record<string, ReplacementStatus>;
  setReplStatus: (ingId: string, s: ReplacementStatus) => void;
}) {
  const pl = { paddingLeft: "52px" };

  if (displayState === "optional") {
    return (
      <p className="pb-3 pr-3 type-body-2 text-foreground whitespace-pre-line" style={pl}>
        {toLines(filteredVerdict?.reason ?? "")}
      </p>
    );
  }

  if (displayState === "optional_fallback") {
    const note = ing.substitute_info?.omit_note;
    return (
      <div className="pb-3 pr-3 space-y-1.5" style={pl}>
        <p className="type-body-2 text-foreground whitespace-pre-line">
          {toLines(note ?? "없어도 완성할 수 있어요.")}
        </p>
        <button
          onClick={(e) => { e.stopPropagation(); setReplStatus(ing.id, "unconfirmed"); }}
          className="type-caption text-secondary-text hover:text-foreground transition-colors"
        >← 선택 취소</button>
      </div>
    );
  }

  if (displayState === "method_change") {
    if (!filteredVerdict) return null;
    const toolName = typeof filteredVerdict.tool === "string"
      ? filteredVerdict.tool
      : filteredVerdict.tool?.name ?? null;
    return (
      <div className="pb-3 pr-3 space-y-2.5" style={pl}>
        <p className="type-body-2 text-foreground flex items-start gap-1.5">
          <ArrowLeftRight className="w-4 h-4 text-secondary-text shrink-0 mt-0.5" />
          <span className="whitespace-pre-line">{toLines(filteredVerdict.reason)}</span>
        </p>
        {filteredVerdict.taste_note && (
          <p className="type-body-2 text-foreground whitespace-pre-line">{toLines(filteredVerdict.taste_note)}</p>
        )}
        {toolName && (
          <p className="type-body-2 text-secondary-text">
            이 방법에는 <span className="type-label text-foreground">{toolName}</span>{iGa(toolName)} 필요해요.
          </p>
        )}
      </div>
    );
  }

  if (displayState === "method_change_fallback") {
    const fallback = ing.substitute_info?.method_change_fallback ?? "";
    return (
      <div className="pb-3 pr-3 space-y-1.5" style={pl}>
        <p className="type-body-2 text-foreground flex items-start gap-1.5">
          <ArrowLeftRight className="w-4 h-4 text-secondary-text shrink-0 mt-0.5" />
          <span className="whitespace-pre-line">{toLines(fallback)}</span>
        </p>
        <button
          onClick={(e) => { e.stopPropagation(); setReplStatus(ing.id, "unconfirmed"); }}
          className="type-caption text-secondary-text hover:text-foreground transition-colors"
        >← 선택 취소</button>
      </div>
    );
  }

  if (displayState === "uncertain") {
    return (
      <p className="pb-3 pr-3 type-body-2 text-foreground whitespace-pre-line" style={pl}>
        {toLines(filteredVerdict?.reason ?? "대체 방법이 불분명해요.")}
      </p>
    );
  }

  if (displayState === "substitute_unconfirmed" || displayState === "substitute_have") {
    if (!filteredVerdict || filteredVerdict.replacements.length === 0) return null;
    const rep = filteredVerdict.replacements[0];
    const status = replStatus[ing.id];
    const description = [filteredVerdict.reason, filteredVerdict.taste_note].filter(Boolean).join(" ");

    return (
      <div className="px-3 pb-3" style={pl}>
        <div className="rounded-lg bg-muted p-4 space-y-2">
          {/* 헤더: 캡션 + 재료명·수량 */}
          <div className="space-y-1">
            <p className="type-caption text-secondary-text">추천 대체 재료</p>
            {(() => {
              const names = rep.name.split("+").map((n) => n.trim());
              const isCombination = names.length > 1 && rep.amount;
              if (!isCombination) {
                return (
                  <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                    <span className="type-heading-3 font-semibold">{rep.name}</span>
                    {rep.amount && <span className="type-body-2 text-secondary-text">{rep.amount}</span>}
                  </div>
                );
              }
              const amounts = rep.amount!.split("·").map((a) => a.trim());
              return (
                <p className="type-heading-3 font-semibold flex flex-wrap gap-x-1.5 items-baseline">
                  {names.map((n, i) => (
                    <span key={i} className="whitespace-nowrap">
                      {i > 0 && <span className="font-normal text-secondary-text mr-1.5">+</span>}
                      {n}
                      {amounts[i] && <span className="font-normal text-secondary-text ml-1 type-body-2">{amounts[i]}</span>}
                    </span>
                  ))}
                </p>
              );
            })()}
          </div>

          {/* 설명 */}
          {description && (
            <p className="type-body-2 text-secondary-text whitespace-pre-line">
              {toLines(description)}
            </p>
          )}

          {/* 구분선 */}
          <div className="border-t border-border" />

          {/* 보유 여부 확인 */}
          <p className="type-caption-strong text-foreground">
            {rep.name}{iGa(rep.name)} 있나요?
          </p>

          {displayState === "substitute_unconfirmed" && (
            <div className="flex gap-2">
              <button
                onClick={(e) => { e.stopPropagation(); setReplStatus(ing.id, "have"); }}
                className="flex-1 min-h-11 rounded-lg border border-border bg-background type-label text-foreground hover:bg-muted/60 active:bg-muted transition-colors flex items-center justify-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5 text-verdict-optional-fg" strokeWidth={2.5} />
                있어요
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setReplStatus(ing.id, "dont_have"); }}
                className="flex-1 min-h-11 rounded-lg border border-border bg-background type-label text-foreground hover:bg-muted/60 active:bg-muted transition-colors flex items-center justify-center gap-1.5"
              >
                <X className="w-3.5 h-3.5 text-destructive" strokeWidth={2.5} />
                없어요
              </button>
            </div>
          )}

          {displayState === "substitute_have" && (
            <div className="flex gap-2">
              <button
                onClick={(e) => { e.stopPropagation(); setReplStatus(ing.id, "unconfirmed"); }}
                className="flex-1 min-h-11 rounded-lg border border-verdict-optional-border bg-verdict-optional-bg type-label text-foreground flex items-center justify-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5 text-verdict-optional-fg" strokeWidth={2.5} />
                있어요
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setReplStatus(ing.id, "dont_have"); }}
                className="flex-1 min-h-11 rounded-lg border border-border bg-background type-label text-foreground hover:bg-muted/60 active:bg-muted transition-colors flex items-center justify-center gap-1.5"
              >
                <X className="w-3.5 h-3.5 text-secondary-text" strokeWidth={2.5} />
                없어요
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (displayState === "failed") {
    return (
      <div className="pb-3 pr-3 space-y-1.5" style={pl}>
        <p className="type-body-2 text-foreground whitespace-pre-line">
          {unresolvedMessage(ing.name)}
        </p>
        <button
          onClick={(e) => { e.stopPropagation(); setReplStatus(ing.id, "unconfirmed"); }}
          className="type-caption text-secondary-text hover:text-foreground transition-colors"
        >← 선택 취소</button>
      </div>
    );
  }

  return null;
}

