"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft, Check, Minus, Pencil, X, Plus,
  ChevronDown, ChevronUp, Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadRecipe, saveRecipe } from "@/lib/recipe-store";
import { Ingredient, ReplacementStatus, RecipeState } from "@/lib/types";
import { trackEvent } from "@/lib/amplitude";
import { cn } from "@/lib/utils";
import { getDummyVerdict, getInlineVerdict } from "@/lib/dummy-data";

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

  // ── Load ──

  useEffect(() => {
    const loaded = loadRecipe(recipeId);
    if (!loaded) { router.replace("/"); return; }
    setState(loaded);
    setIngredients(loaded.correctedIngredients ?? loaded.extraction.ingredients);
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
    const verdict = getInlineVerdict(ingredientId);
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
    const v = getInlineVerdict(ing.id);
    if (!v) { hasUnjudgeable = true; continue; }
    if (v.judgement === "optional") continue;
    if (v.judgement === "uncertain") { hasFailedReplacement = true; continue; }
    if (v.judgement === "substitute") {
      const sub = v.replacements[0];
      if (!sub) { hasFailedReplacement = true; continue; }
      const rStatus = replacementStatus[sub.name];
      if (!rStatus || rStatus === "unconfirmed") { hasUnconfirmedReplacement = true; continue; }
      if (rStatus === "have") continue;
      // dont_have → 재판정
      const retrial = getInlineVerdict(ing.id, [sub.name]);
      if (!retrial || retrial.judgement === "uncertain") { hasFailedReplacement = true; continue; }
      if (retrial.judgement === "optional") continue;
      if (retrial.judgement === "substitute") {
        const newSub = retrial.replacements[0];
        if (!newSub) { hasFailedReplacement = true; continue; }
        const newRStatus = replacementStatus[newSub.name];
        if (!newRStatus || newRStatus === "unconfirmed") { hasUnconfirmedReplacement = true; continue; }
        if (newRStatus === "have") continue;
        hasFailedReplacement = true; // 재판정 대체재도 없음
      }
    }
  }

  const hasUnresolvedIngredient =
    hasUnconfirmedReplacement || hasFailedReplacement || hasUnjudgeable;

  let ctaHint: string | null = null;
  let ctaLabel = "";
  let ctaDisabled = false;
  let ctaAction: (() => void) | null = null;
  const showBasicRecipeBtn = excluded.length > 0;

  if (excluded.length === 0) {
    ctaLabel = "기본 레시피 보기";
    ctaAction = goBasicRecipe;
  } else if (hasExcludedEssential) {
    ctaHint = "지금은 재료가 부족해요. 나중에 만들 수 있도록 기본 레시피를 저장해 보세요.";
    ctaLabel = "레시피에 반영하기";
    ctaDisabled = true;
  } else if (hasFailedReplacement || hasUnjudgeable) {
    ctaHint = "대체할 방법을 찾지 못한 재료가 있어요. 맞춤 레시피를 만들 수 없어요.";
    ctaLabel = "레시피에 반영하기";
    ctaDisabled = true;
  } else if (hasUnconfirmedReplacement) {
    ctaHint = "대체재가 있는지 확인해 주세요.";
    ctaLabel = "레시피에 반영하기";
    ctaDisabled = true;
  } else {
    ctaLabel = "레시피에 반영하기";
    ctaAction = goPersonalized;
  }

  // ── 이동 ──

  function goBasicRecipe() {
    persist({
      excluded,
      replacementStatus,
      correctedIngredients: ingredients,
      verdict: undefined,
      verdictId: undefined,
    });
    trackEvent("Basic Recipe Saved", { recipe_id: recipeId, excluded_count: excluded.length });
    router.push(`/recipe/${recipeId}/card`);
  }

  function goPersonalized() {
    // 방어 코드: UI 비활성화를 우회한 호출 차단
    if (hasExcludedEssential || hasUnresolvedIngredient) return;

    const excludedReplacements = Object.entries(replacementStatus)
      .filter(([, s]) => s === "dont_have")
      .map(([name]) => name);

    const verdict = getDummyVerdict(excluded, excludedReplacements, ingredients);
    const verdictId = crypto.randomUUID();
    persist({ excluded, verdict, verdictId, replacementStatus, correctedIngredients: ingredients });

    const substituted = verdict.changes.filter((c) => c.judgement === "substitute").length;
    const omitted = verdict.changes.filter((c) => c.judgement === "optional").length;
    trackEvent("Recipe Personalized", {
      excluded_count: excluded.length,
      substituted_count: substituted,
      omitted_count: omitted,
      recipe_id: recipeId,
    });
    router.push(`/recipe/${recipeId}/card`);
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
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-5 py-4 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="text-muted-foreground hover:text-foreground transition-colors"
          aria-label="뒤로"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="type-heading-3 truncate flex-1">재료 확인</h1>
      </div>

      <div className="flex-1 max-w-content-max mx-auto w-full pb-40">
        <div className="px-5 pt-5 space-y-5">

          {/* 불러온 레시피 */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-secondary">
            <div className="min-w-0">
              <p className="type-caption text-muted-foreground">불러온 레시피</p>
              <p className="type-heading-3 truncate">{state.extraction.title ?? "레시피"}</p>
            </div>
            {state.imageDataUrl && (
              <button
                onClick={() => setShowOriginal(true)}
                className="shrink-0 flex items-center gap-1.5 type-caption text-muted-foreground hover:text-foreground transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                원본 보기
              </button>
            )}
          </div>

          {/* 안내 문구 */}
          <div className="!mt-4 mb-4">
            <h2 className="type-heading-1 text-foreground">
              집에 없거나<br />먹지 않는 재료만 눌러주세요.
            </h2>
            <p className="mt-1.5 type-body-1 text-muted-foreground">
              없는 재료를 선택하면 대체·생략 방법을 찾아드려요.
            </p>
          </div>

          {/* 재료 목록 */}
          <div className="!mt-4">
            <div className="flex items-center justify-end mb-2">
              <button
                onClick={toggleEditMode}
                className="flex items-center gap-1 type-caption-strong text-muted-foreground hover:text-foreground transition-colors"
              >
                <Pencil className="w-3 h-3" />
                {isEditMode ? "완료" : "편집"}
              </button>
            </div>

            <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
              {ingredients.map((ing) => {
                const isExcluded = excluded.includes(ing.id);
                const isEditing = editingId === ing.id;
                const isEssential = ing.importance === "essential";

                return (
                  <div key={ing.id}>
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
                            "p-3 flex items-center gap-3",
                            !isEditMode && "cursor-pointer active:bg-muted/50"
                          )}
                          onClick={() => !isEditMode && toggleExcluded(ing.id)}
                          role={!isEditMode ? "button" : undefined}
                        >
                          <div
                            className={cn(
                              "shrink-0 w-7 h-7 rounded-full flex items-center justify-center transition-colors",
                              isExcluded ? "bg-red-500 text-white" : "bg-primary text-primary-foreground"
                            )}
                          >
                            {isExcluded
                              ? <Minus className="w-3.5 h-3.5" strokeWidth={3} />
                              : <Check className="w-3.5 h-3.5" strokeWidth={3} />
                            }
                          </div>

                          <div className={cn("flex-1 min-w-0", isExcluded && !isEditMode && "opacity-40")}>
                            <span className="type-heading-3">{ing.name}</span>
                            {ing.amount && (
                              <span className="ml-1.5 type-body-2 text-muted-foreground">{ing.amount}</span>
                            )}
                          </div>

                          {isEssential && !isEditMode && (
                            <span className="shrink-0 type-caption-strong text-muted-foreground px-2 py-0.5 rounded-xs border border-border">
                              필수
                            </span>
                          )}

                          {isEditMode && (
                            <div
                              className="flex items-center gap-0.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button onClick={() => startEdit(ing)} className="p-1.5 text-muted-foreground hover:text-foreground transition-colors">
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button onClick={() => deleteIngredient(ing.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* 필수 재료 제외: 인라인 경고 */}
                        {isExcluded && isEssential && ing.importance_reason && (
                          <p className="pb-3 pr-3 type-caption text-muted-foreground" style={{ paddingLeft: "52px" }}>
                            {ing.importance_reason}
                          </p>
                        )}

                        {/* 비필수 재료 제외: 인라인 대체 판정 */}
                        {isExcluded && !isEssential && !isEditMode && (
                          <InlineVerdictSection
                            ingredientId={ing.id}
                            replacementStatus={replacementStatus}
                            setReplStatus={setReplStatus}
                          />
                        )}
                      </>
                    )}
                  </div>
                );
              })}

              {isEditMode && (
                <div className="p-3">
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
                      className="flex items-center gap-1.5 type-caption text-muted-foreground hover:text-foreground transition-colors"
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
              <span>조리 순서 {steps.length}단계</span>
              {stepsOpen
                ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
                : <ChevronDown className="w-4 h-4 text-muted-foreground" />
              }
            </button>
            {stepsOpen && (
              <ol className="space-y-2.5">
                {steps.map((step, i) => (
                  <li key={i} className="flex gap-3 type-body-2">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-muted text-muted-foreground type-caption-strong flex items-center justify-center mt-0.5">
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
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-content-max bg-background/95 backdrop-blur-sm border-t border-border p-4">
        <div className="space-y-2">
          {ctaHint && (
            <p className="type-caption text-muted-foreground text-center">{ctaHint}</p>
          )}
          <Button
            variant="brand"
            size="lg"
            className="w-full font-semibold"
            disabled={ctaDisabled || isEditMode}
            onClick={() => ctaAction?.()}
          >
            {ctaLabel}
          </Button>
          {showBasicRecipeBtn && (
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              disabled={isEditMode}
              onClick={goBasicRecipe}
            >
              기본 레시피 보기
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
  replacementStatus,
  setReplStatus,
}: {
  ingredientId: string;
  replacementStatus: Record<string, ReplacementStatus>;
  setReplStatus: (name: string, s: ReplacementStatus) => void;
}) {
  const verdict = getInlineVerdict(ingredientId);
  if (!verdict) return null;

  const pl = { paddingLeft: "52px" };

  if (verdict.judgement === "optional") {
    return (
      <p className="pb-3 pr-3 type-caption text-muted-foreground" style={pl}>
        {verdict.reason}
      </p>
    );
  }

  if (verdict.judgement === "substitute") {
    const sub = verdict.replacements[0];
    if (!sub) return null;
    const rStatus = replacementStatus[sub.name];

    return (
      <div className="pb-3 pr-3 space-y-2.5" style={pl}>
        <div className="flex items-baseline gap-2">
          <span className="type-caption text-muted-foreground shrink-0">대신</span>
          <span className="type-label">{sub.name}</span>
          {sub.amount && (
            <span className="type-body-2 text-muted-foreground">{sub.amount}</span>
          )}
        </div>
        <p className="type-caption text-muted-foreground">{verdict.reason}</p>
        {verdict.taste_note && (
          <p className="type-caption text-muted-foreground">{verdict.taste_note}</p>
        )}

        {(!rStatus || rStatus === "unconfirmed") && (
          <div className="flex gap-2">
            <button
              onClick={(e) => { e.stopPropagation(); setReplStatus(sub.name, "have"); }}
              className="flex-1 py-1.5 rounded-lg border border-border type-label text-foreground hover:bg-muted transition-colors"
            >
              있어요
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setReplStatus(sub.name, "dont_have"); }}
              className="flex-1 py-1.5 rounded-lg border border-border type-label text-foreground hover:bg-muted transition-colors"
            >
              없어요
            </button>
          </div>
        )}

        {rStatus === "have" && (
          <div className="flex items-center gap-2">
            <span className="type-label text-foreground">✓ 있어요</span>
            <button
              onClick={(e) => { e.stopPropagation(); setReplStatus(sub.name, "unconfirmed"); }}
              className="type-caption text-muted-foreground underline"
            >
              변경
            </button>
          </div>
        )}

        {rStatus === "dont_have" && (
          <RetrialVerdictSection
            ingredientId={ingredientId}
            excludedReplacement={sub.name}
            replacementStatus={replacementStatus}
            setReplStatus={setReplStatus}
          />
        )}
      </div>
    );
  }

  if (verdict.judgement === "uncertain") {
    return (
      <p className="pb-3 pr-3 type-caption text-muted-foreground" style={pl}>
        {verdict.reason}
      </p>
    );
  }

  return null;
}

// ─── 없어요 → 재판정 결과 ────────────────────────────────────────────────────

function RetrialVerdictSection({
  ingredientId,
  excludedReplacement,
  replacementStatus,
  setReplStatus,
}: {
  ingredientId: string;
  excludedReplacement: string;
  replacementStatus: Record<string, ReplacementStatus>;
  setReplStatus: (name: string, s: ReplacementStatus) => void;
}) {
  const retrial = getInlineVerdict(ingredientId, [excludedReplacement]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="type-label text-foreground">✗ 없어요</span>
        <button
          onClick={(e) => { e.stopPropagation(); setReplStatus(excludedReplacement, "unconfirmed"); }}
          className="type-caption text-muted-foreground underline"
        >
          변경
        </button>
      </div>

      {retrial && retrial.judgement === "substitute" && retrial.replacements[0] && (() => {
        const newSub = retrial.replacements[0];
        const newRStatus = replacementStatus[newSub.name];
        return (
          <div className="space-y-2">
            <div className="flex items-baseline gap-2">
              <span className="type-caption text-muted-foreground shrink-0">대신</span>
              <span className="type-label">{newSub.name}</span>
              {newSub.amount && (
                <span className="type-body-2 text-muted-foreground">{newSub.amount}</span>
              )}
            </div>
            <p className="type-caption text-muted-foreground">{retrial.reason}</p>
            {(!newRStatus || newRStatus === "unconfirmed") && (
              <div className="flex gap-2">
                <button
                  onClick={(e) => { e.stopPropagation(); setReplStatus(newSub.name, "have"); }}
                  className="flex-1 py-1.5 rounded-lg border border-border type-label text-foreground hover:bg-muted transition-colors"
                >
                  있어요
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setReplStatus(newSub.name, "dont_have"); }}
                  className="flex-1 py-1.5 rounded-lg border border-border type-label text-foreground hover:bg-muted transition-colors"
                >
                  없어요
                </button>
              </div>
            )}
            {newRStatus === "have" && (
              <div className="flex items-center gap-2">
                <span className="type-label text-foreground">✓ 있어요</span>
                <button
                  onClick={(e) => { e.stopPropagation(); setReplStatus(newSub.name, "unconfirmed"); }}
                  className="type-caption text-muted-foreground underline"
                >
                  변경
                </button>
              </div>
            )}
            {newRStatus === "dont_have" && (
              <p className="type-caption text-muted-foreground">
                다른 적절한 대체재를 찾기 어려워요. 필요한 재료를 준비해 주세요.
              </p>
            )}
          </div>
        );
      })()}

      {retrial && retrial.judgement !== "substitute" && (
        <p className="type-caption text-muted-foreground">{retrial.reason}</p>
      )}
    </div>
  );
}
