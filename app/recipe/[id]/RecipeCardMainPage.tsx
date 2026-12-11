"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadRecipe } from "@/lib/recipe-store";
import { FinalIngredient, RecipeState } from "@/lib/types";
import { trackEvent } from "@/lib/amplitude";
import { cn } from "@/lib/utils";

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
      }));

  const mainIngredients = rawIngredients.filter((i) => !i.category || i.category === "main");
  const seasoningIngredients = rawIngredients.filter(
    (i) => i.category === "seasoning" || i.category === "other"
  );
  const hasGroups = mainIngredients.length > 0 && seasoningIngredients.length > 0;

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

  // 대체 재료 레이블 (맞춤 레시피 전용)
  const replaceLabels = new Map<string, string>();
  if (showPersonalized && verdict) {
    for (const change of verdict.changes) {
      if (change.judgement !== "substitute") continue;
      const orig = baseIngredients.find((i) => i.id === change.ingredient_id);
      if (!orig) continue;
      for (const rep of change.replacements) {
        replaceLabels.set(rep.name, `${orig.name} 대체`);
      }
    }
  }
  const getSubLabel = (ingName: string): string | null => {
    for (const part of ingName.split("·")) {
      const label = replaceLabels.get(part);
      if (label) return label;
    }
    return null;
  };

  const IngredientCard = ({ ing, subLabel }: { ing: FinalIngredient; subLabel?: string | null }) => (
    <div className="rounded-lg p-3 flex flex-col items-center gap-2" style={{ backgroundColor: "#FAFAF9" }}>
      {ing.emoji && <span className="text-xl leading-none">{ing.emoji}</span>}
      <div className="flex items-center gap-1 min-w-0">
        <p className="type-heading-3 leading-snug truncate" style={{ color: "#1E1A14" }}>{ing.name}</p>
        {subLabel && <span className="type-caption shrink-0" style={{ color: "#9E8C7C" }}>{subLabel}</span>}
        {ing.amount && (
          <span className="type-body-2 tabular-nums shrink-0" style={{ color: "#726558" }}>{ing.amount}</span>
        )}
      </div>
    </div>
  );

  return (
    <div
      ref={exportRef as React.RefObject<HTMLDivElement>}
      className="rounded-xl overflow-hidden shadow-sm"
      style={{
        backgroundColor: "#FFFFFF",
        fontFamily:
          "var(--font-sans), 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', 'Malgun Gothic', sans-serif",
      }}
    >
      {/* 01. 요리 소개 */}
      <div className="p-6" style={{ borderBottom: "1px solid #E8E4DF" }}>
        <div className="flex items-center gap-4">
          <span className="text-5xl leading-none shrink-0">{dishEmoji}</span>
          <div className="min-w-0">
            <h2 className="type-heading-1" style={{ color: "#1E1A14" }}>{title}</h2>
            {(cookTime || serving) && (
              <div className="flex flex-wrap gap-2 mt-2">
                {cookTime && (
                  <span
                    className="type-caption-strong px-2.5 py-1 rounded-full whitespace-nowrap"
                    style={{ backgroundColor: "#EDEAE7", color: "#363028" }}
                  >
                    ⏱ {cookTime}
                  </span>
                )}
                {serving && (
                  <span
                    className="type-caption-strong px-2.5 py-1 rounded-full whitespace-nowrap"
                    style={{ backgroundColor: "#EDEAE7", color: "#363028" }}
                  >
                    👤 {serving}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 02. 재료 준비 */}
      <div className="px-6 py-5" style={{ borderBottom: "1px solid #E8E4DF" }}>
        <p
          className="type-caption-strong tracking-widest uppercase mb-2"
          style={{ color: "#363028" }}
        >
          재료
        </p>
        {hasGroups ? (
          <div className="space-y-4">
            <div>
              <div className="grid grid-cols-3 gap-2">
                {mainIngredients.map((ing, i) => (
                  <IngredientCard key={i} ing={ing} subLabel={getSubLabel(ing.name)} />
                ))}
              </div>
            </div>
            <div>
              <div className="divide-y" style={{ borderColor: "#E8E4DF" }}>
                {seasoningIngredients.map((ing, i) => {
                  const subLabel = getSubLabel(ing.name);
                  return (
                    <div key={i} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        {ing.emoji && <span className="text-base shrink-0">{ing.emoji}</span>}
                        <span className="type-heading-3" style={{ color: "#1E1A14" }}>{ing.name}</span>
                        {subLabel && <span className="type-caption shrink-0" style={{ color: "#9E8C7C" }}>{subLabel}</span>}
                      </div>
                      {ing.amount && (
                        <span className="type-body-2 shrink-0 tabular-nums" style={{ color: "#726558" }}>{ing.amount}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {rawIngredients.map((ing, i) => <IngredientCard key={i} ing={ing} subLabel={getSubLabel(ing.name)} />)}
          </div>
        )}
      </div>

      {/* 03. 조리 순서 */}
      <div className="px-6 py-5" style={{ borderBottom: "1px solid #E8E4DF" }}>
        <p
          className="type-caption-strong tracking-widest uppercase mb-4"
          style={{ color: "#363028" }}
        >
          조리 방법
        </p>
        <ol className="space-y-4">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-4 items-start">
              <span
                className="shrink-0 font-black leading-none w-7 text-right"
                style={{ color: "#363028", fontSize: "22px", fontVariantNumeric: "tabular-nums" }}
              >
                {i + 1}
              </span>
              <span className="type-body-2 pt-0.5" style={{ color: "#726558" }}>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* 04. 재료 변경 안내 (맞춤 레시피에서만) */}
      {hasChanges && (
        <div className="px-6 py-5" style={{ borderBottom: hasTips ? "1px solid #E8E4DF" : undefined }}>
          <p className="type-caption-strong" style={{ color: "#363028" }}>내 재료에 맞게 바꿨어요</p>
          <p className="mt-1 type-caption" style={{ color: "#726558" }}>
            {changeLabels.join(", ")}
          </p>
        </div>
      )}

      {/* 05. 요리 메모 (tips만) */}
      {hasTips && (
        <div className="px-6 py-5" style={{ borderBottom: "1px solid #E8E4DF" }}>
          <div className="rounded-lg p-4" style={{ backgroundColor: "#EDEAE7" }}>
            <p className="type-caption-strong mb-2" style={{ color: "#363028" }}>
              💡 요리 메모
            </p>
            {tips.map((tip, i) => (
              <p key={i} className="type-caption" style={{ color: "#585046" }}>
                · {tip}
              </p>
            ))}
          </div>
        </div>
      )}

      {/* 06. 하단 정보 */}
      <div className="px-6 py-4 flex items-center justify-between">
        {extraction.source ? (
          <p className="type-caption truncate pr-4" style={{ color: "#9E8C7C" }}>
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
  const cardRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RecipeState | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"original" | "personalized">("personalized");

  const isPersonalized = !!state?.verdict;
  const mode: "original" | "personalized" = isPersonalized ? activeTab : "original";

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
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2.5,
        backgroundColor: "#FFFFFF",
      });
      const title = state?.extraction.title ?? "recipe";
      const filename = `${title.replace(/\s+/g, "_")}_레시피.png`;
      const recipeType = isPersonalized && activeTab === "personalized" ? "personalized" : "original";

      if (navigator.share) {
        try {
          const blob = await (await fetch(dataUrl)).blob();
          const file = new File([blob], filename, { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: `${title} 레시피` });
            trackEvent("Recipe Exported", {
              export_method: "share",
              recipe_type: recipeType,
              recipe_id: recipeId,
            });
            return;
          }
        } catch {
          // Fall through to download
        }
      }

      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      trackEvent("Recipe Exported", {
        export_method: "download",
        recipe_type: recipeType,
        recipe_id: recipeId,
      });
    } catch {
      setExportError("이미지를 저장하지 못했어요. 다시 시도해 주세요.");
      const recipeType = isPersonalized && activeTab === "personalized" ? "personalized" : "original";
      trackEvent("Recipe Export Failed", { fail_reason: "html2canvas_error", recipe_type: recipeType, recipe_id: recipeId });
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
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#FAFAF9" }}>
      {/* Header */}
      <div className="sticky top-0 z-10 border-b border-border px-5 py-4 flex items-center gap-3" style={{ backgroundColor: "#FAFAF9" }}>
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

        {/* 탭 선택 (개인화 완료 시에만) */}
        {isPersonalized && (
          <div className="flex rounded-full border border-border bg-secondary p-0.5 mb-4">
            <button
              onClick={() => handleTabChange("original")}
              className={cn(
                "flex-1 py-1.5 rounded-full type-caption-strong transition-colors text-center",
                activeTab === "original" ? "bg-background text-foreground" : "text-secondary-text"
              )}
            >
              기본 레시피
            </button>
            <button
              onClick={() => handleTabChange("personalized")}
              className={cn(
                "flex-1 py-1.5 rounded-full type-caption-strong transition-colors text-center",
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
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-content-max border-t border-border p-4" style={{ backgroundColor: "#FAFAF9" }}>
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
