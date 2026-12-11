"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, Check, Pencil, X, Plus,
  ChevronDown, ChevronUp, ArrowLeftRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadRecipe, saveRecipe } from "@/lib/recipe-store";
import { Ingredient, ReplacementStatus, RecipeState, VerdictResult } from "@/lib/types";
import { trackEvent } from "@/lib/amplitude";
import { cn } from "@/lib/utils";
import { getInlineVerdict, getInlineVerdictFromIngredient, InlineVerdict } from "@/lib/dummy-data";
import { toast } from "sonner";

const toLines = (text: string) => text.replace(/([.!?])\s+/g, "$1\n");

// 한국어 목적격 조사 (을/를)
function eulReul(name: string): string {
  const code = name.charCodeAt(name.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0 ? "을" : "를";
  return "를";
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
  const [stepsOpen, setStepsOpen] = useState(false);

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
    const ing = ingredients.find((i) => i.id === ingredientId);
    const verdict: InlineVerdict | null =
      (ing ? getInlineVerdictFromIngredient(ing) : null) ?? getInlineVerdict(ingredientId);
    if (!verdict) return;
    const names = verdict.replacements.map((r) => r.name);
    if (names.length === 0) return;
    setReplacementStatus((prev) => {
      const next = { ...prev };
      names.forEach((n) => delete next[n]);
      return next;
    });
  }

  // ── 토글 ──

  function toggleExcluded(id: string) {
    if (isEditMode) return;
    if (excluded.includes(id)) {
      clearReplacementStatusFor(id);
    }
    setExcluded((prev) =>
      prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]
    );
  }

  function setReplStatus(name: string, s: ReplacementStatus) {
    setReplacementStatus((prev) => ({ ...prev, [name]: s }));
  }

  // ── CTA 계산 ──

  const hasExcludedEssential = ingredients.some(
    (i) => excluded.includes(i.id) && i.importance === "essential"
  );

  // 비필수 제외 재료 중 미해결 여부를 세분화하여 추적
  let hasUnconfirmedReplacement = false;
  let hasFailedReplacement = false;   // uncertain 또는 대체재 없음
  let hasUnjudgeable = false;         // 더미 판정 불가 (커스텀 재료 등)

  for (const ing of ingredients.filter(
    (i) => excluded.includes(i.id) && i.importance !== "essential"
  )) {
    const v = getInlineVerdictFromIngredient(ing) ?? getInlineVerdict(ing.id);
    if (!v) { hasUnjudgeable = true; continue; }
    if (v.judgement === "optional") continue;
    if (v.judgement === "uncertain") { hasFailedReplacement = true; continue; }
    if (v.judgement === "method_change") continue; // 항상 해결됨
    if (v.judgement === "substitute") {
      const sub = v.replacements[0];
      // 대체재 목록 없음 = 추출 단계에서 미확정 → verdict API가 처리하므로 통과
      if (!sub) continue;
      const rStatus = replacementStatus[sub.name];
      if (!rStatus || rStatus === "unconfirmed") { hasUnconfirmedReplacement = true; continue; }
      if (rStatus === "have") continue;
      hasFailedReplacement = true; // dont_have → 미해결 (재판정 없음)
    }
  }

  const hasUnresolvedIngredient =
    hasUnconfirmedReplacement || hasFailedReplacement || hasUnjudgeable;

  let ctaHint: string | null = null;
  let ctaLabel = "";
  let ctaDisabled = false;
  let ctaAction: (() => void) | null = null;
  let showDualCta = false;

  const isUnresolvable = hasExcludedEssential || hasFailedReplacement || hasUnjudgeable;

  if (excluded.length === 0) {
    ctaLabel = "재료 그대로 레시피 만들기";
    ctaAction = goBasicRecipe;
  } else if (isUnresolvable) {
    ctaHint = "지금 재료로는 만들기 어려워요.\n레시피를 먼저 정리해 두고, 재료를 준비한 뒤 만들어 보세요.";
    ctaLabel = "재료 그대로 레시피 만들기";
    ctaAction = goBasicRecipe;
  } else {
    showDualCta = true;
    ctaLabel = "내 재료에 맞게 레시피 만들기";
    if (hasUnconfirmedReplacement) {
      ctaHint = "대체 재료가 있는지 확인해 주세요.";
      ctaDisabled = true;
    } else {
      ctaAction = goPersonalized;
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
    });
    trackEvent("Basic Recipe Saved", { recipe_id: recipeId, excluded_count: excluded.length });
    router.push(`/recipe/${recipeId}/card`);
  }

  async function goPersonalized() {
    if (hasExcludedEssential || hasUnresolvedIngredient || isPersonalizing) return;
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
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const errorCode = body.error ?? "verdict_failed";
        let errorMsg = "맞춤 레시피를 생성하지 못했어요. 다시 시도해 주세요.";
        if (errorCode === "quota_exceeded") {
          errorMsg = "무료 사용 한도를 초과했어요. 잠시 후 다시 시도해 주세요.";
        }
        toast.error(errorMsg);
        return;
      }

      const verdict = await res.json();

      const verdictId = crypto.randomUUID();
      persist({ excluded, verdict, verdictId, replacementStatus, correctedIngredients: ingredients });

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
      router.push(`/recipe/${recipeId}/card`);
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

  const steps = state.extraction.steps;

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
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-surface mb-6">
            <div className="min-w-0">
              <p className="type-caption text-secondary-text">불러온 레시피</p>
              <p className="type-heading-3 truncate">{state.extraction.title ?? "레시피"}</p>
            </div>
            <button
              onClick={() => setShowOriginal(true)}
              className="shrink-0 type-caption-strong text-secondary-text hover:text-foreground transition-colors"
            >
              이미지 보기
            </button>
          </div>

          {/* 안내 문구 */}
          <div className="!mt-4 mb-0">
            <h2 className="type-heading-1 text-foreground">
              집에 없는 재료를 눌러주세요.
            </h2>
            <p className="mt-1.5 type-body-1 text-secondary-text">
              선택한 재료의 대체, 생략 방법을 찾아드려요.<br />없다면 바로 레시피를 만들어봐요.
            </p>
          </div>

          {/* 재료 목록 */}
          <div className="!mt-0">
            <div className="flex items-center justify-end mb-2">
              <button
                onClick={toggleEditMode}
                className="px-2 type-caption-strong text-secondary-text hover:text-foreground transition-colors"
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
                          <div
                            className={cn(
                              "shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors",
                              isExcluded ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"
                            )}
                          >
                            {isExcluded
                              ? <X className="w-3.5 h-3.5" strokeWidth={3} />
                              : <Check className="w-3.5 h-3.5" strokeWidth={3} />
                            }
                          </div>

                          <div className="flex-1 min-w-0">
                            <span className="type-heading-3">{ing.name}</span>
                            {ing.amount && (
                              <span className="ml-1.5 type-body-2 text-secondary-text">{ing.amount}</span>
                            )}
                          </div>

                          {isEssential && !isEditMode && (
                            <span className="shrink-0 type-caption-strong text-secondary-text bg-surface px-2.5 py-0.5 rounded-full">
                              필수
                            </span>
                          )}
                          {isExcluded && !isEssential && !isEditMode && (() => {
                            const iv = getInlineVerdictFromIngredient(ing) ?? getInlineVerdict(ing.id);
                            if (!iv) return null;
                            if (iv.judgement === "method_change") return (
                              <span className="shrink-0 type-caption-strong text-verdict-method-fg bg-verdict-method-bg px-2.5 py-0.5 rounded-full">조리법 변경</span>
                            );
                            if (iv.judgement === "substitute") return (
                              <span className="shrink-0 type-caption-strong text-verdict-substitute-fg bg-verdict-substitute-bg px-2.5 py-0.5 rounded-full">재료 변경</span>
                            );
                            if (iv.judgement === "optional") return (
                              <span className="shrink-0 type-caption-strong text-verdict-optional-fg bg-verdict-optional-bg px-2.5 py-0.5 rounded-full">없어도 가능</span>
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

                        {/* 비필수 재료 제외: 인라인 대체 판정 (필수 재료 부족 상태이면 숨김) */}
                        {isExcluded && !isEssential && !isEditMode && !hasExcludedEssential && (
                          <div>
                            <InlineVerdictSection
                              ingredientId={ing.id}
                              ingredientName={ing.name}
                              ingredient={ing}
                              replacementStatus={replacementStatus}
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

          {/* 조리 순서 */}
          <div>
            <button
              onClick={() => setStepsOpen((p) => !p)}
              className="w-full flex items-center justify-between py-3 type-label"
            >
              <span>조리 방법 {steps.length}단계</span>
              {stepsOpen
                ? <ChevronUp className="w-4 h-4 text-secondary-text" />
                : <ChevronDown className="w-4 h-4 text-secondary-text" />
              }
            </button>
            {stepsOpen && (
              <ol className="space-y-2.5">
                {steps.map((step, i) => (
                  <li key={i} className="flex gap-3 type-body-2">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-muted text-secondary-text type-caption-strong flex items-center justify-center mt-0.5">
                      {i + 1}
                    </span>
                    <span className="text-foreground">{step}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>

      {/* Sticky CTA */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-content-max bg-muted border-t border-border p-4">
        <div className="space-y-2">
          {ctaHint && (
            <p className="type-caption text-secondary-text text-center whitespace-pre-line">{ctaHint}</p>
          )}
          <Button
            variant="brand"
            size="lg"
            className="w-full font-semibold"
            disabled={ctaDisabled || isEditMode || isPersonalizing}
            onClick={() => ctaAction?.()}
          >
            {isPersonalizing ? "맞춤 레시피 생성 중…" : ctaLabel}
          </Button>
          {showDualCta && (
            <Button
              variant="outline"
              size="lg"
              className="w-full bg-background"
              disabled={isEditMode}
              onClick={goBasicRecipe}
            >
              재료 그대로 레시피 만들기
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── 인라인 대체 판정 ─────────────────────────────────────────────────────────

function InlineVerdictSection({
  ingredientId,
  ingredientName,
  ingredient,
  replacementStatus,
  setReplStatus,
}: {
  ingredientId: string;
  ingredientName: string;
  ingredient?: Ingredient;
  replacementStatus: Record<string, ReplacementStatus>;
  setReplStatus: (name: string, s: ReplacementStatus) => void;
}) {
  const verdict = (ingredient ? getInlineVerdictFromIngredient(ingredient) : null) ?? getInlineVerdict(ingredientId);
  if (!verdict) return null;

  const pl = { paddingLeft: "52px" };

  if (verdict.judgement === "optional") {
    return (
      <p className="pb-3 pr-3 type-body-2 text-foreground whitespace-pre-line" style={pl}>
        {toLines(verdict.reason)}
      </p>
    );
  }

  if (verdict.judgement === "substitute") {
    const reps = verdict.replacements;
    // 대체재 목록이 없으면 (추출 단계에서 아직 미확정) 사유 텍스트만 표시
    if (reps.length === 0) {
      return verdict.reason ? (
        <p className="pb-3 pr-3 type-body-2 text-foreground whitespace-pre-line" style={pl}>
          {toLines(verdict.reason)}
        </p>
      ) : null;
    }
    // 단일·조합 대체 모두 첫 번째 항목 이름을 상태 키로 사용
    const statusKey = reps[0].name;
    const rStatus = replacementStatus[statusKey];

    return (
      <div className="pb-3 pr-3 space-y-2.5" style={pl}>
        {/* 대체재 목록 */}
        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
          <ArrowLeftRight className="w-4 h-4 text-secondary-text shrink-0 self-center" />
          <span className="type-caption text-secondary-text shrink-0">대신</span>
          {reps.map((r, i) => (
            <span key={r.name} className="inline-flex items-baseline gap-1">
              <span className="type-heading-3">{r.name}</span>
              {r.amount && (
                <span className="type-body-1 text-secondary-text">{r.amount}</span>
              )}
              {i < reps.length - 1 && (
                <span className="type-caption text-secondary-text">+</span>
              )}
            </span>
          ))}
        </div>
        <p className="type-body-2 text-foreground whitespace-pre-line">
          {toLines([verdict.reason, verdict.taste_note].filter(Boolean).join(" "))}
        </p>

        {(!rStatus || rStatus === "unconfirmed") && (
          <div className="flex gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); setReplStatus(statusKey, "have"); }}
              className="flex-1 py-1.5 rounded-lg border border-border type-label text-foreground hover:bg-muted transition-colors flex items-center justify-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 text-verdict-optional-fg" strokeWidth={2.5} />
              있어요
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setReplStatus(statusKey, "dont_have"); }}
              className="flex-1 py-1.5 rounded-lg border border-border type-label text-foreground hover:bg-muted transition-colors flex items-center justify-center gap-1.5"
            >
              <X className="w-3.5 h-3.5 text-destructive" strokeWidth={2.5} />
              없어요
            </button>
          </div>
        )}

        {rStatus === "have" && (
          <div className="flex items-center gap-2">
            <span className="type-label text-foreground">✓ 있어요</span>
            <button
              onClick={(e) => { e.stopPropagation(); setReplStatus(statusKey, "unconfirmed"); }}
              className="type-caption text-secondary-text underline"
            >
              변경
            </button>
          </div>
        )}

        {rStatus === "dont_have" && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="type-label text-foreground">✗ 없어요</span>
              <button
                onClick={(e) => { e.stopPropagation(); setReplStatus(statusKey, "unconfirmed"); }}
                className="type-caption text-secondary-text underline"
              >
                변경
              </button>
            </div>
            <p className="type-body-2 text-foreground whitespace-pre-line">
              {unresolvedMessage(ingredientName)}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (verdict.judgement === "uncertain") {
    return (
      <p className="pb-3 pr-3 type-body-2 text-foreground whitespace-pre-line" style={pl}>
        {toLines(verdict.reason)}
      </p>
    );
  }

  if (verdict.judgement === "method_change") {
    const lines = verdict.reason.split("\n");
    const headline = lines[0];
    const body = lines.slice(1).join("\n");

    return (
      <div className="pb-3 pr-3 space-y-2.5" style={pl}>
        {/* 핵심 안내 (굵게) */}
        <p className="type-heading-3 text-foreground flex items-center gap-1.5">
          <ArrowLeftRight className="w-4 h-4 text-secondary-text shrink-0" />
          {headline}
        </p>

        {/* 변경된 조리법 + 맛·식감 차이 (문장 단위 줄바꿈) */}
        {(body || verdict.taste_note) && (
          <p className="type-body-2 text-foreground whitespace-pre-line">
            {toLines([body, verdict.taste_note].filter(Boolean).join(" "))}
          </p>
        )}

        {/* 필요한 도구 안내 (확인 불필요, 정보 제공만) */}
        {verdict.tool && (
          <p className="type-body-2 text-secondary-text">
            이 방법에는 <span className="type-label text-foreground">{verdict.tool.name}</span>{iGa(verdict.tool.name)} 필요해요.
          </p>
        )}
      </div>
    );
  }

  return null;
}

