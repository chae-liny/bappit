"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Clock, Download, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadRecipe } from "@/lib/recipe-store";
import { FinalIngredient, Ingredient, RecipeState } from "@/lib/types";
import { trackEvent } from "@/lib/amplitude";
import { cn } from "@/lib/utils";

// ─── Key ingredient selection (deterministic) ────────────────────────────────

function selectKeyFromBase(ingredients: Ingredient[]): Ingredient[] {
  const scored = ingredients.map((ing, idx) => {
    const catScore = ing.category === "main" ? 3 : ing.category === "other" ? 2 : 0;
    const impScore = ing.importance === "essential" ? 4 : ing.importance === "substitutable" ? 2 : 0;
    const aiBonus = ing.is_key_ingredient === true ? 0.5 : 0;
    return { ing, score: catScore + impScore + aiBonus, idx };
  });
  const qualified = scored.filter(({ score, ing }) =>
    score >= 5 || (score >= 4 && ing.is_key_ingredient === true)
  );
  qualified.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return qualified.map(({ ing }) => ing);
}

function selectKeyFromFinal(ingredients: FinalIngredient[]): FinalIngredient[] {
  const keyed = ingredients
    .map((ing, idx) => ({ ing, idx }))
    .filter(({ ing }) => ing.is_key_ingredient === true);
  keyed.sort((a, b) => {
    const catScore = (ing: FinalIngredient) =>
      ing.category === "main" ? 2 : ing.category === "other" ? 1 : 0;
    return catScore(b.ing) - catScore(a.ing) || a.idx - b.idx;
  });
  return keyed.map(({ ing }) => ing);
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
  const dishEmoji = extraction.emoji ?? "🍽️";
  const cookTime = extraction.cook_time;
  const serving = extraction.serving_size;

  // 기본 레시피 기준: 사용자가 편집한 재료(correctedIngredients) → 없으면 원본 extraction
  const baseIngredients = state.correctedIngredients ?? extraction.ingredients;

  const rawIngredients: FinalIngredient[] = showPersonalized
    ? verdict!.final_ingredients
    : baseIngredients.map((i) => ({
      name: i.name,
      amount: i.amount,
      category: i.category,
      emoji: i.emoji,
      is_key_ingredient: i.is_key_ingredient,
    }));

  // 주재료 결정: 원본은 importance+category 기반 점수, 개인화는 AI is_key_ingredient 기반
  const keyIngredients: FinalIngredient[] = showPersonalized
    ? selectKeyFromFinal(rawIngredients)
    : selectKeyFromBase(baseIngredients).map((i) => ({
        name: i.name, amount: i.amount, category: i.category, emoji: i.emoji, is_key_ingredient: true,
      }));
  const keyNames = new Set(keyIngredients.map((i) => i.name));
  const otherIngredients = rawIngredients.filter((i) => !keyNames.has(i.name));

  const steps = showPersonalized ? verdict!.final_steps : extraction.steps;
  const tips = showPersonalized ? verdict!.tips : extraction.source_tips;

  const changeLabels = showPersonalized
    ? (verdict!.changes ?? [])
      .map((c) => {
        const ing = baseIngredients.find((i) => i.id === c.ingredient_id);
        if (!ing) return null;
        if (c.judgement === "substitute" && c.replacements.length > 0) {
          return `${ing.name} → ${c.replacements[0].name}`;
        }
        if (c.judgement === "optional") return `${ing.name} 생략`;
        if (c.judgement === "method_change") return `${ing.name} → 조리법 변경`;
        return null;
      })
      .filter(Boolean) as string[]
    : [];

  const hasTips = tips.length > 0;
  const hasChanges = changeLabels.length > 0;

  const IngredientCard = ({ ing, horizontal = false }: { ing: FinalIngredient; horizontal?: boolean }) => (
    <div className={cn("rounded-lg p-3 bg-muted", horizontal ? "flex flex-row items-center gap-3" : "flex flex-col items-center gap-2")}>
      {ing.emoji && <span className={cn("leading-none shrink-0", horizontal ? "text-2xl" : "text-xl")}>{ing.emoji}</span>}
      <div className={cn("flex flex-wrap gap-x-1 gap-y-0 min-w-0", horizontal ? "items-center" : "items-center justify-center")}>
        <p className={cn("type-label font-semibold text-foreground break-words", !horizontal && "text-center")}>{ing.name}</p>
        {ing.amount && (
          <span className="type-label font-normal text-secondary-text">{ing.amount}</span>
        )}
      </div>
    </div>
  );

  return (
    <div
      ref={exportRef as React.RefObject<HTMLDivElement>}
      className="rounded-xl overflow-hidden shadow-sm bg-background"
      style={{
        fontFamily:
          "var(--font-sans), 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif",
      }}
    >
      {/* 01. 요리 소개 */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-4">
          <span className="text-4xl leading-none shrink-0">{dishEmoji}</span>
          <div className="min-w-0">
            <h2 className="type-heading-1 text-foreground">{title}</h2>
            {(cookTime || serving) && (
              <div className="flex flex-wrap gap-3 mt-1">
                {cookTime && (
                  <span className="type-caption text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3 shrink-0" />
                    {cookTime}
                  </span>
                )}
                {serving && (
                  <span className="type-caption text-muted-foreground flex items-center gap-1">
                    <User className="w-3 h-3 shrink-0" />
                    {serving}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 02. 재료 준비 */}
      <div className="px-6 py-5 border-b border-border">
        <p className="type-caption-strong mb-2 text-primary">
          재료
        </p>
        {keyIngredients.length > 0 ? (
          <div className="space-y-4">
            <div className="space-y-2">
              {getKeyIngredientRows(keyIngredients).map((row, rowIdx) => (
                <div
                  key={rowIdx}
                  className={cn(
                    row.length === 1 ? "flex" :
                    row.length === 2 ? "grid grid-cols-2 gap-2" :
                    "grid grid-cols-3 gap-2"
                  )}
                >
                  {row.map((ing, i) => (
                    <IngredientCard key={i} ing={ing} horizontal={row.length === 1} />
                  ))}
                </div>
              ))}
            </div>
            {otherIngredients.length > 0 && (
              <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                {otherIngredients.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {ing.emoji && <span className="text-sm shrink-0">{ing.emoji}</span>}
                      <span className="type-label text-foreground">{ing.name}</span>
                    </div>
                    {ing.amount && (
                      <span className="type-label font-normal shrink-0 tabular-nums text-secondary-text">{ing.amount}</span>
                    )}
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
                  <span className="type-label text-foreground">{ing.name}</span>
                </div>
                {ing.amount && (
                  <span className="type-label font-normal shrink-0 tabular-nums text-secondary-text">{ing.amount}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 03. 조리 순서 */}
      <div className="px-6 py-5 border-b border-border">
        <p className="type-caption-strong mb-2 text-primary">
          조리 방법
        </p>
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
      </div>


      {/* 05. 팁 (tips만) */}
      {hasTips && (
        <div className="px-6 py-5 border-b border-border">
          <p className="type-caption-strong mb-1 text-primary">
            팁
          </p>
          {tips.map((tip, i) => (
            <p key={i} className="type-caption text-muted-foreground">
              · {tip}
            </p>
          ))}
        </div>
      )}

      {/* 06. 하단 정보 */}
      <div className="px-6 py-4 flex items-center justify-between">
        {extraction.source ? (
          <p className="type-caption truncate pr-4 text-subtle-foreground">
            출처 {extraction.source}
          </p>
        ) : (
          <span />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/bappit.svg" alt="bappit" width={58} height={14} className="shrink-0" />
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function RecipeCardMainPage({ recipeId }: { recipeId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const cardRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RecipeState | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  // URL ?tab= 파라미터로 진입 탭 결정 (없으면 original 기본값)
  const initialTab: "original" | "personalized" =
    searchParams.get("tab") === "personalized" ? "personalized" : "original";
  const [activeTab, setActiveTab] = useState<"original" | "personalized">(initialTab);

  // verdictSource === "personalized"일 때만 탭 노출 (기존 레시피대로 정리하기 경로는 탭 없음)
  const showTabs = state?.verdictSource === "personalized";
  const mode: "original" | "personalized" = showTabs ? activeTab : "original";

  useEffect(() => {
    const loaded = loadRecipe(recipeId);
    if (!loaded) {
      router.replace("/");
      return;
    }
    setState(loaded);
    trackEvent("Recipe Card Viewed", {
      recipe_id: recipeId,
      recipe_type: loaded.verdict ? "personalized" : "original",
    });
  }, [recipeId, router]);

  function handleTabChange(tab: "original" | "personalized") {
    setActiveTab(tab);
    trackEvent("Recipe Tab Switched", { to: tab, recipe_id: recipeId });
  }

  async function handleExport() {
    if (!cardRef.current || isExporting) return;
    setIsExporting(true);
    setExportError(null);

    const TARGET_W = 1080;
    const TARGET_H = 2340;

    try {
      const { toPng } = await import("html-to-image");
      const el = cardRef.current;

      // 카드의 현재 CSS 너비를 기준으로 1080px 출력에 맞는 pixelRatio 계산
      const cssWidth = el.getBoundingClientRect().width;
      const pixelRatio = TARGET_W / cssWidth;

      // truncate → 줄바꿈 허용 (computed style 반영됨)
      el.classList.add("exporting");
      let fullDataUrl: string;
      try {
        fullDataUrl = await toPng(el, {
          pixelRatio,
          backgroundColor: "#FFFFFF",
          cacheBust: true,
        });
      } finally {
        el.classList.remove("exporting");
      }

      // 전체 이미지 로드 후 2340px 단위 페이지 분리
      const img = new Image();
      img.src = fullDataUrl;
      await new Promise<void>((resolve) => { img.onload = () => resolve(); });

      const totalHeight = img.height;
      const pages: string[] = [];

      if (totalHeight <= TARGET_H) {
        // 단일 페이지: 하단 여백을 흰색으로 패딩해 규격 통일
        const canvas = document.createElement("canvas");
        canvas.width = TARGET_W;
        canvas.height = TARGET_H;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, TARGET_W, TARGET_H);
        ctx.drawImage(img, 0, 0);
        pages.push(canvas.toDataURL("image/png"));
      } else {
        // 다중 페이지: TARGET_H 단위로 슬라이스
        let offset = 0;
        while (offset < totalHeight) {
          const sliceH = Math.min(TARGET_H, totalHeight - offset);
          const canvas = document.createElement("canvas");
          canvas.width = TARGET_W;
          canvas.height = TARGET_H;
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, TARGET_W, TARGET_H);
          ctx.drawImage(img, 0, offset, TARGET_W, sliceH, 0, 0, TARGET_W, sliceH);
          pages.push(canvas.toDataURL("image/png"));
          offset += TARGET_H;
        }
      }

      const baseTitle = state?.extraction.title ?? "recipe";
      const safeName = baseTitle.replace(/\s+/g, "_");
      const recipeType = showTabs && activeTab === "personalized" ? "personalized" : "original";
      const makeFilename = (i: number) =>
        `${safeName}_레시피${pages.length > 1 ? `_${i + 1}` : ""}.png`;

      // 단일 페이지일 때만 공유 시도
      if (pages.length === 1 && navigator.share) {
        try {
          const blob = await (await fetch(pages[0])).blob();
          const file = new File([blob], makeFilename(0), { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: `${baseTitle} 레시피` });
            trackEvent("Recipe Exported", { export_method: "share", recipe_type: recipeType, recipe_id: recipeId, pages: 1 });
            return;
          }
        } catch {
          // 공유 실패 시 다운로드로 전환
        }
      }

      for (let i = 0; i < pages.length; i++) {
        const a = document.createElement("a");
        a.href = pages[i];
        a.download = makeFilename(i);
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        if (i < pages.length - 1) await new Promise((r) => setTimeout(r, 400));
      }

      trackEvent("Recipe Exported", {
        export_method: "download",
        recipe_type: recipeType,
        recipe_id: recipeId,
        pages: pages.length,
      });
    } catch {
      setExportError("이미지를 저장하지 못했어요. 다시 시도해 주세요.");
      trackEvent("Recipe Export Failed", { fail_reason: "export_error", recipe_id: recipeId });
    } finally {
      setIsExporting(false);
    }
  }

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b border-border px-5 py-4 flex items-center gap-3 bg-muted">
        <button
          onClick={() => router.back()}
          className="text-secondary-text hover:text-foreground transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <h1 className="type-heading-3 flex-1 truncate">
          {state.extraction.title ?? "레시피"}
        </h1>
      </div>

      <div className="flex-1 max-w-md mx-auto w-full px-5 py-5 pb-40">
        {exportError && (
          <div className="mb-4 p-3.5 rounded-lg bg-warning-subtle border border-warning-border">
            <p className="type-caption text-warning-fg">{exportError}</p>
          </div>
        )}

        {/* 탭 선택 (맞춤 레시피 생성 시에만) */}
        {showTabs && (
          <div className="flex rounded-full border border-border bg-secondary p-0.5 mb-4">
            <button
              onClick={() => handleTabChange("original")}
              className={cn(
                "flex-1 py-1.5 rounded-full type-label transition-colors text-center",
                activeTab === "original" ? "bg-background text-foreground" : "text-secondary-text"
              )}
            >
              원본 레시피
            </button>
            <button
              onClick={() => handleTabChange("personalized")}
              className={cn(
                "flex-1 py-1.5 rounded-full type-label transition-colors text-center",
                activeTab === "personalized" ? "bg-background text-foreground" : "text-secondary-text"
              )}
            >
              맞춤 레시피
            </button>
          </div>
        )}

        <RecipeCardDisplay
          state={state}
          exportRef={cardRef as React.RefObject<HTMLDivElement>}
          mode={mode}
        />

      </div>

      {/* Sticky CTAs */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-content-max border-t border-border p-4 bg-muted">
        <div className="space-y-2">
          <Button
            variant="brand"
            size="lg"
            className="w-full font-semibold"
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                저장 중…
              </span>
            ) : (
              <>
                <Download className="w-4 h-4" />
                이미지 저장하기
              </>
            )}
          </Button>

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1 h-12 justify-center bg-background font-semibold"
              onClick={() => router.back()}
            >
              재료 선택 바꾸기
            </Button>
            <Button
              variant="outline"
              className="flex-1 h-12 justify-center bg-background font-semibold"
              onClick={() => router.replace("/")}
            >
              다른 레시피 올리기
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
