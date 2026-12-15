"use client";

import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Clock, Download, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IngredientCard } from "@/components/ui/ingredient-card";
import { loadRecipe } from "@/lib/recipe-store";
import { FinalIngredient, Ingredient, RecipeState } from "@/lib/types";
import { selectKeyIngredientIds } from "@/lib/recipe-utils";
import { trackEvent } from "@/lib/analytics";
import { cn, formatAmount } from "@/lib/utils";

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

function eulReulCard(name: string): string {
  const code = name.charCodeAt(name.length - 1);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0 ? "을" : "를";
  return "를";
}

function ChangeSummaryCard({ state }: { state: RecipeState }) {
  const { verdict } = state;
  if (!verdict) return null;

  const baseIngredients = state.correctedIngredients ?? state.extraction.ingredients;
  const changes = verdict.changes ?? [];

  const substitutes = changes
    .filter((c) => c.judgement === "substitute" && c.replacements.length > 0)
    .flatMap((c) => {
      const from = baseIngredients.find((i) => i.id === c.ingredient_id)?.name;
      if (!from) return [];
      return [{ from, to: c.replacements }];
    });

  const omitted = changes
    .filter((c) => c.judgement === "optional")
    .map((c) => baseIngredients.find((i) => i.id === c.ingredient_id)?.name)
    .filter((n): n is string => !!n);

  const methodChanges = changes
    .filter((c) => c.judgement === "method_change")
    .map((c) => ({
      name: baseIngredients.find((i) => i.id === c.ingredient_id)?.name ?? "",
      reason: c.reason,
    }))
    .filter((m) => m.name);

  // Each visible replacement amount can account for one matching final row.
  // A retained ingredient may share the name but still have a separate quantity change.
  const displayedReplacementAmounts = new Map<string, number>();
  const amountKey = (name: string, amount: string) =>
    JSON.stringify([name, amount.replace(/\s+/g, "")]);

  for (const { to } of substitutes) {
    for (const replacement of to) {
      const amount = formatAmount(replacement.amount);
      if (!amount) continue;
      const key = amountKey(replacement.name, amount);
      displayedReplacementAmounts.set(key, (displayedReplacementAmounts.get(key) ?? 0) + 1);
    }
  }

  const amountChanges = (verdict.final_ingredients ?? []).flatMap((fi) => {
    const fiAmt = formatAmount(fi.amount);
    if (!fiAmt) return [];

    const key = amountKey(fi.name, fiAmt);
    const displayed = displayedReplacementAmounts.get(key) ?? 0;
    if (displayed > 0) {
      displayedReplacementAmounts.set(key, displayed - 1);
      return [];
    }

    const baseAmt = formatAmount(baseIngredients.find((bi) => bi.name === fi.name)?.amount);
    if (!baseAmt || amountKey(fi.name, baseAmt) === key) return [];
    return [{ name: fi.name, from: baseAmt, to: fiAmt }];
  });

  const hasAnyChange =
    substitutes.length > 0 || omitted.length > 0 || methodChanges.length > 0 || amountChanges.length > 0;
  if (!hasAnyChange) return null;

  // 조리 과정 변경 설명: optional → 과정 제외 안내, method_change → AI reason
  const stepParts: string[] = [];
  if (omitted.length > 0) {
    const namesStr = omitted.join(", ");
    stepParts.push(`${namesStr}${eulReulCard(omitted[omitted.length - 1])} 넣는 과정을 제외했어요.`);
  }
  for (const m of methodChanges) {
    if (m.reason) stepParts.push(m.reason);
  }

  return (
    <div className="rounded-xl p-4 bg-bg-brand-weak">
      <div className="flex items-center gap-2 text-fg-neutral-subtle">

        <span className="type-caption text-fg-neutral-muted">바꾼 재료</span>
      </div>

      <div className="mt-1 space-y-2">
        {substitutes.map((s, i) => (
          <div key={i} className="flex items-start gap-0">

            <span className="type-label text-fg-neutral">
              {s.from} →{" "}
              {s.to.map((r, j) => (
                <span key={j}>
                  {j > 0 && <span className="text-fg-neutral-muted"> + </span>}
                  {r.name}
                  {formatAmount(r.amount) && <span className="text-fg-neutral-muted"> {formatAmount(r.amount)}</span>}
                </span>
              ))}
            </span>
          </div>
        ))}

        {omitted.length > 0 && (
          <div className="flex items-start gap-3">
            <span className="type-label text-fg-neutral-muted shrink-0 min-w-[rem]">생략</span>
            <span className="type-body-2 text-fg-neutral">{omitted.join(", ")}</span>
          </div>
        )}

        {methodChanges.map((m, i) => (
          <div key={i} className="flex items-start gap-3">
            <span className="type-label text-fg-neutral-muted shrink-0 min-w-[3rem]">조리법</span>
            <span className="type-body-2 text-fg-neutral">
              <strong>{m.name}</strong> 없이 대체 조리
            </span>
          </div>
        ))}

        {amountChanges.map((a, i) => (
          <div key={i} className="flex items-start gap-3">
            <span className="type-label text-fg-neutral-muted shrink-0 min-w-[3rem]">수량</span>
            <span className="type-body-2 text-fg-neutral">
              {a.name} {a.from} → <strong>{a.to}</strong>
            </span>
          </div>
        ))}
      </div>

      {stepParts.length > 0 && (
        <>
          <div className="mt-3 border-t border-stroke-neutral-muted" />
          <p className="mt-3 type-body-2 text-fg-neutral-muted">{stepParts.join(" ")}</p>
        </>
      )}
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

  // 주재료 결정: 원본·맞춤 모두 canonical 기준으로 통일
  // 맞춤 탭은 patchVerdictWithCanonical이 이미 is_key_ingredient를 보정함
  const keyIngredients: FinalIngredient[] = showPersonalized
    ? getKeyIngredientsForPersonalized(rawIngredients)
    : getKeyIngredientsForOriginal(baseIngredients, state.canonicalKeyIngredientIds);
  const keyNames = new Set(keyIngredients.map((i) => i.name));
  const otherIngredients = rawIngredients.filter((i) => !keyNames.has(i.name));

  const steps = showPersonalized ? verdict!.final_steps : extraction.steps;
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
      <div className="p-6 border-b border-stroke-neutral-muted">
        <div className="flex items-center gap-4">
          <span className="text-4xl leading-none shrink-0">{dishEmoji}</span>
          <div className="min-w-0">
            <h2 className="type-title-1 text-fg-neutral">{title}</h2>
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
              <div className="grid grid-cols-2 px-2 gap-x-6 gap-y-2">
                {otherIngredients.map((ing, i) => (
                  <div key={i} className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {ing.emoji && <span className="text-sm shrink-0">{ing.emoji}</span>}
                      <span className="type-label text-fg-neutral">{ing.name}</span>
                    </div>
                    {formatAmount(ing.amount) && (
                      <span className="type-label font-normal shrink-0 tabular-nums text-fg-neutral-subtle">{formatAmount(ing.amount)}</span>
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
                {formatAmount(ing.amount) && (
                  <span className="type-label font-normal shrink-0 tabular-nums text-fg-neutral-muted">{formatAmount(ing.amount)}</span>
                )}
              </div>
            ))}
          </div>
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
                {step.endsWith(".") ? step : `${step}.`}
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
        <Spinner className="size-6 text-fg-neutral" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-bg-layer-basement">
      {/* Header */}
      <div className="sticky top-0 z-20 px-6 py-4 flex items-center gap-3 bg-bg-layer-basement">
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

      <div className="flex-1 max-w-md mx-auto w-full px-6 py-5 pb-40">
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

        <RecipeCardDisplay
          state={state}
          exportRef={cardRef as React.RefObject<HTMLDivElement>}
          mode={mode}
        />

      </div>

      {/* Sticky CTAs */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-content-max bg-bg-layer-basement shadow-bottom p-6">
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
              className="flex-1 h-14 justify-center bg-bg-neutral-weak"
              onClick={() => router.back()}
            >

              <span className="type-heading-3">재료 선택 바꾸기</span>
            </Button>
            <Button
              variant="secondary"
              className="flex-1 h-14 justify-center bg-bg-neutral-weak"
              onClick={() => router.replace("/")}
            >
              <span className="type-heading-3">다른 레시피 올리기</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
