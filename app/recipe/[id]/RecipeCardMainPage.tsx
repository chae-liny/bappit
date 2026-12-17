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
import { cn, formatChipAmount, normalizeUnitDisplay } from "@/lib/utils";
import { removeIngredientAmounts } from "@/lib/cooking-steps";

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
    <div className="rounded-xl p-4 bg-bg-brand-weak">
      <span className="type-caption text-fg-neutral-muted">바꾼 재료</span>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {allItems.map((item, i) => (
          <span
            key={i}
            className="inline-flex flex-wrap items-baseline gap-x-1 rounded-sm bg-bg-layer-default px-2 py-1"
          >
            <span className="type-caption-strong text-fg-neutral">{item.from}</span>
            <span className="type-caption-strong text-fg-neutral-subtle">→</span>
            {item.toParts.map((part, j) => (
              <Fragment key={j}>
                {j > 0 && <span className="type-caption-strong text-fg-neutral-subtle">+</span>}
                <span className="type-caption-strong text-fg-neutral">{part}</span>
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

  const dispAmt = (ing: FinalIngredient): string | null => {
    const orig = formatChipAmount(ing.amount);
    if (orig) return orig;
    const sug = formatChipAmount(ing.suggested_amount);
    return sug ? `${sug}*` : null;
  };
  const hasSuggestedAmounts = rawIngredients.some(
    (ing) => !formatChipAmount(ing.amount) && formatChipAmount(ing.suggested_amount),
  );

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
  const tips = showPersonalized ? verdict!.tips : extraction.source_tips;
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
      <div className="px-6 py-5 border-b border-stroke-neutral-muted">
        <div className="flex items-center gap-4">
          <span className="text-4xl leading-none shrink-0">{dishEmoji}</span>
          <div className="min-w-0">
            <h2 className="type-heading-1 text-fg-neutral">{title}</h2>
            {(cookTime || serving) && (
              <div className="flex flex-wrap gap-3 mt-1">
                {cookTime && (
                  <span className="type-caption text-fg-neutral-subtle flex items-center gap-1">
                    <Clock className="w-3 h-3 shrink-0" />
                    {cookTime}
                  </span>
                )}
                {serving && (
                  <span className="type-caption text-fg-neutral-subtle flex items-center gap-1">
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
      <div className="px-6 py-5 border-b border-stroke-neutral-muted">
        <p className="type-caption-strong mb-2 text-fg-neutral-subtle">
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
              <div className="grid grid-cols-2 px-2 gap-x-6 gap-y-1.5">
                {otherIngredients.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {ing.emoji && <span className="text-sm shrink-0">{ing.emoji}</span>}
                      <span className="type-label text-fg-neutral">{ing.name}</span>
                    </div>
                    {dispAmt(ing) && (
                      <span className="type-label font-normal shrink-0 tabular-nums text-fg-neutral-subtle">{dispAmt(ing)}</span>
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
                  <span className="type-label text-fg-neutral">{ing.name}</span>
                </div>
                {dispAmt(ing) && (
                  <span className="type-label font-normal shrink-0 tabular-nums text-fg-neutral-muted">{dispAmt(ing)}</span>
                )}
              </div>
            ))}
          </div>
        )}
        {hasSuggestedAmounts && (
          <p className="mt-2 type-caption text-fg-neutral-subtle">* AI가 추천한 수량이에요.</p>
        )}
      </div>

      {/* 03. 조리 순서 */}
      <div className="px-6 py-5 border-b border-stroke-neutral-muted">
        <p className="type-caption-strong mb-2 text-fg-neutral-subtle">
          조리 방법
        </p>
        <ol className="space-y-2">
          {steps.map((step, i) => (
            <li key={i} className="flex gap-2 type-body-2">
              <span className="shrink-0 w-5 h-5 rounded-full bg-bg-neutral-muted text-fg-neutral-subtle type-caption-strong flex items-center justify-center mt-0">
                {i + 1}
              </span>
              <span className="text-fg-neutral">
                {(() => { const s = normalizeUnitDisplay(step); return s.endsWith(".") ? s : `${s}.`; })()}
              </span>
            </li>
          ))}
        </ol>
      </div>


      {/* 05. 팁 (tips만) */}
      {tips.length > 0 && (
        <div className="px-6 py-5 border-b border-stroke-neutral-muted">
          <p className="type-caption-strong mb-2 text-fg-neutral-subtle">
            팁
          </p>
          <div className="space-y-1">
            {tips.map((tip, i) => (
              <p key={i} className="type-caption text-fg-neutral">
                · {tip}
              </p>
            ))}
          </div>
        </div>
      )}

      {notes?.length > 0 && (
        <div className="px-6 py-5 border-b border-stroke-neutral-muted">
          <p className="type-caption-strong mb-2 text-fg-neutral-subtle">참고 사항</p>
          <div className="space-y-1">
            {notes.map((note, i) => (
              <p key={i} className="type-caption text-fg-neutral">· {note}</p>
            ))}
          </div>
        </div>
      )}

      {/* 06. 하단 정보 */}
      <div className="px-6 py-4 flex items-center justify-between">
        {extraction.source ? (
          <p className="type-caption truncate pr-4 text-fg-neutral-subtle">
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
  const ctaRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RecipeState | null>(null);
  const [bottomClearance, setBottomClearance] = useState(160);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [hasExported, setHasExported] = useState(false);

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
      toast.error("저장된 조리 순서를 확인할 수 없어요. 레시피를 다시 입력해 주세요.", { id: "recipe-reanalysis" });
      router.replace("/");
      return;
    }
    setState(loaded);
    trackEvent("Recipe Card Viewed", {
      recipe_id: recipeId,
      recipe_type: loaded.verdict ? "personalized" : "original",
    });
  }, [recipeId, router]);

  useEffect(() => {
    const cta = ctaRef.current;
    if (!cta) return;
    const updateClearance = () => {
      const viewport = window.visualViewport;
      const keyboardInset = viewport
        ? Math.max(0, window.innerHeight - viewport.offsetTop - viewport.height)
        : 0;
      setBottomClearance(Math.max(160, Math.ceil(cta.getBoundingClientRect().height) + 24 + keyboardInset));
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

  async function handleExport() {
    if (!cardRef.current || isExporting) return;

    const recipeType = showTabs && activeTab === "personalized" ? "personalized" : "original";
    trackEvent("Recipe Export Requested", { recipe_type: recipeType, recipe_id: recipeId });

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

      // iOS Photos에서 상태바+내비게이션바(≈103pt)가 이미지 상단을 오버레이하여
      // 제목이 가려지는 문제를 방지하기 위해 첫 페이지 상단에 여백 추가
      const TOP_PADDING = 200;

      if (totalHeight <= TARGET_H) {
        // 단일 페이지: 카드가 잘리지 않는 범위에서 상단 여백 적용
        const drawY = Math.min(TOP_PADDING, TARGET_H - totalHeight);
        const canvas = document.createElement("canvas");
        canvas.width = TARGET_W;
        canvas.height = TARGET_H;
        const ctx = canvas.getContext("2d")!;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, TARGET_W, TARGET_H);
        ctx.drawImage(img, 0, drawY);
        pages.push(canvas.toDataURL("image/png"));
      } else {
        // 다중 페이지: 첫 페이지에만 상단 여백 적용, 이후 페이지는 기존 방식
        let offset = 0;
        let isFirst = true;
        while (offset < totalHeight) {
          const topPad = isFirst ? TOP_PADDING : 0;
          const sliceH = Math.min(TARGET_H - topPad, totalHeight - offset);
          const canvas = document.createElement("canvas");
          canvas.width = TARGET_W;
          canvas.height = TARGET_H;
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, TARGET_W, TARGET_H);
          ctx.drawImage(img, 0, offset, TARGET_W, sliceH, 0, topPad, TARGET_W, sliceH);
          pages.push(canvas.toDataURL("image/png"));
          offset += sliceH;
          isFirst = false;
        }
      }

      const baseTitle = state?.extraction.title ?? "recipe";
      const safeName = baseTitle.replace(/\s+/g, "_");
      const makeFilename = (i: number) =>
        `${safeName}_레시피${pages.length > 1 ? `_${i + 1}` : ""}.png`;

      // 단일 페이지일 때만 공유 시도
      if (pages.length === 1 && navigator.share) {
        try {
          const blob = await (await fetch(pages[0])).blob();
          const file = new File([blob], makeFilename(0), { type: "image/png" });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({ files: [file], title: `${baseTitle} 레시피` });
            setHasExported(true);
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

      setHasExported(true);
      trackEvent("Recipe Exported", {
        export_method: "download",
        recipe_type: recipeType,
        recipe_id: recipeId,
        pages: pages.length,
      });
    } catch {
      setExportError("이미지를 저장하지 못했어요. 다시 시도해 주세요.");
      trackEvent("Recipe Export Failed", { fail_reason: "export_error", recipe_type: recipeType, recipe_id: recipeId });
    } finally {
      setIsExporting(false);
    }
  }

  if (!state) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="size-6 text-fg-neutral" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-bg-layer-default">
      {/* Header */}
      <div className="sticky top-0 z-20 px-page-x py-4 flex items-center gap-3 bg-bg-layer-default">
        <button
          onClick={() => router.back()}
          className="text-fg-neutral-muted hover:text-fg-neutral transition-colors"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="type-heading-3 flex-1 truncate">
          레시피 카드
        </h1>
      </div>

      <div className="flex-1 max-w-md mx-auto w-full px-page-x pt-2 pb-5" style={{ paddingBottom: bottomClearance }}>
        {exportError && (
          <div className="mb-4 p-3.5 rounded-lg bg-bg-critical-weak border border-transparent">
            <p className="type-caption text-fg-critical-contrast">{exportError}</p>
          </div>
        )}

        {/* 탭 선택 (맞춤 레시피 생성 시에만) */}
        {showTabs && (
          <div className="relative flex rounded-lg bg-bg-neutral-weak p-1 mb-4">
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
                activeTab === "original" ? "text-fg-neutral" : "text-fg-neutral-muted"
              )}
            >
              기존 레시피
            </button>
            <button
              onClick={() => handleTabChange("personalized")}
              className={cn(
                "relative z-10 flex-1 py-1.5 type-label text-center transition-colors duration-200",
                activeTab === "personalized" ? "text-fg-neutral" : "text-fg-neutral-muted"
              )}
            >
              맞춤 레시피
            </button>
          </div>
        )}

        {/* 변경 사항 안내 카드: 맞춤 레시피 탭에서만 표시, 이미지 저장 대상 제외 */}
        {mode === "personalized" && (
          <div className="mb-4">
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
          ctaRef={ctaRef}
          recipeId={recipeId}
          resultId={state.verdictId}
          recipeType={mode}
          onSubmit={async () => true}
        />

      </div>

      {/* Sticky CTAs */}
      <div ref={ctaRef} className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-content-max bg-bg-layer-default shadow-bottom px-page-x pt-3.5 pb-5">
        <div className="space-y-2">
          <Button
            variant="brand"
            size="lg"
            className="w-full"
            onClick={handleExport}
            loading={isExporting}
            loadingText={<span className="type-heading-3">이미지 저장 중…</span>}
          >
            <Download className="w-4 h-4" />
            <span className="type-heading-3">이미지 저장하기</span>
          </Button>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="default"
              className="flex-1 justify-center h-12"
              onClick={() => {
                trackEvent("Recipe Edit Clicked", { recipe_type: mode, recipe_id: recipeId });
                router.back();
              }}
            >
              <span className="type-label">재료 선택 바꾸기</span>
            </Button>
            <Button
              variant="secondary"
              size="default"
              className="flex-1 justify-center h-12"
              onClick={() => {
                trackEvent("Recipe Restarted", { recipe_type: mode, exported: hasExported, recipe_id: recipeId });
                router.replace("/");
              }}
            >
              <span className="type-label">다른 레시피 올리기</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
