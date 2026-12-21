"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { trackMixpanelOnly } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export type RecipeFeedbackRating = "positive" | "negative";

type RecipeFeedbackProps = {
  ctaRef?: RefObject<HTMLDivElement | null>;
  recipeId?: string;
  resultId?: string;
  recipeType?: string;
  inputType?: string;
  initialRating?: RecipeFeedbackRating | null;
  initialOpinion?: string;
  initialSubmitted?: boolean;
  onSubmit?: (rating: RecipeFeedbackRating, opinion: string) => boolean | Promise<boolean>;
};

export function RecipeFeedback({
  ctaRef,
  recipeId,
  resultId,
  recipeType,
  inputType,
  initialRating = null,
  initialOpinion = "",
  initialSubmitted = false,
  onSubmit,
}: RecipeFeedbackProps) {
  const [rating, setRating] = useState<RecipeFeedbackRating | null>(initialRating);
  const [opinion, setOpinion] = useState(initialOpinion);
  const [submitted, setSubmitted] = useState(initialSubmitted);
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const viewedRef = useRef(false);
  const prevRatingRef = useRef<RecipeFeedbackRating | null>(null);
  const canSend = rating !== null && opinion.trim().length > 0 && !submitting;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !viewedRef.current) {
          viewedRef.current = true;
          trackMixpanelOnly("Feedback Viewed", { recipe_type: recipeType, recipe_id: recipeId, result_id: resultId, input_type: inputType });
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [recipeId, resultId, recipeType, inputType]);

  const keepInputVisible = useCallback(() => {
    window.requestAnimationFrame(() => {
      const input = textareaRef.current;
      if (!input || document.activeElement !== input) return;
      const viewport = window.visualViewport;
      const viewportBottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const ctaTop = ctaRef?.current?.getBoundingClientRect().top ?? viewportBottom;
      const availableBottom = Math.min(viewportBottom, ctaTop) - 24;
      const overlap = input.getBoundingClientRect().bottom - availableBottom;
      if (overlap > 0) window.scrollBy({ top: overlap, behavior: "smooth" });
    });
  }, [ctaRef]);

  useEffect(() => {
    window.visualViewport?.addEventListener("resize", keepInputVisible);
    window.addEventListener("resize", keepInputVisible);
    return () => {
      window.visualViewport?.removeEventListener("resize", keepInputVisible);
      window.removeEventListener("resize", keepInputVisible);
    };
  }, [keepInputVisible]);

  async function submitOpinion() {
    const trimmed = opinion.trim();
    if (!rating || !trimmed || !onSubmit || submitting) return;
    setSubmitting(true);
    try {
      if (await onSubmit(rating, trimmed)) {
        trackMixpanelOnly("Feedback Submitted", {
          rating,
          opinion_length: trimmed.length,
          recipe_type: recipeType,
          recipe_id: recipeId,
          result_id: resultId,
          input_type: inputType,
        });
        setSubmitted(true);
      }
    } catch {
      // 전송 실패 시 초안을 유지하고 완료 문구를 표시하지 않는다.
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section ref={sectionRef} className="mt-6 bg-bg-layer-default p-4 flex flex-col items-center" aria-label="레시피 피드백">
      <p className="type-label text-fg-neutral-primary mb-3 text-center">이 레시피가 도움이 됐나요?</p>
      <div className="flex justify-center gap-2">
        {([
          { value: "positive", label: "도움 됐어요", Icon: ThumbsUp },
          { value: "negative", label: "아쉬워요", Icon: ThumbsDown },
        ] as const).map(({ value, label, Icon }) => (
          <Button
            key={value}
            type="button"
            variant="secondary"
            size="md"
            aria-pressed={rating === value}
            disabled={submitted}
            onClick={() => {
              if (prevRatingRef.current !== value) {
                prevRatingRef.current = value;
                trackMixpanelOnly("Feedback Rating Selected", {
                  rating: value,
                  recipe_type: recipeType,
                  recipe_id: recipeId,
                  result_id: resultId,
                  input_type: inputType,
                });
              }
              setRating(value);
              setSubmitted(false);
            }}
            className={cn(
              "w-auto shrink-0 whitespace-nowrap border-0 focus-visible:border-0 gap-2",
              rating === value
                ? "bg-bg-layer-default text-fg-neutral-primary hover:bg-bg-layer-default active:bg-bg-layer-default shadow-[inset_0_0_0_2px_var(--stroke-brand-solid)]"
                : "bg-bg-neutral-muted text-fg-neutral-secondary"
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Button>
        ))}
      </div>
      {rating && (submitted ? (
        <p className="mt-3 type-body-2 text-fg-neutral-secondary" role="status">의견을 남겨주셔서 감사해요.</p>
      ) : (
        <div className="mt-3 w-full overflow-hidden rounded-lg border border-stroke-neutral-muted bg-bg-layer-default transition-all focus-within:border-stroke-brand-weak focus-within:ring-[4px] focus-within:ring-bg-brand-weak">
          <Textarea
            ref={textareaRef}
            value={opinion}
            onChange={(event) => setOpinion(event.target.value)}
            onFocus={keepInputVisible}
            onInput={keepInputVisible}
            placeholder={rating === "positive" ? "어떤 점이 좋았나요?" : "어떤 점이 아쉬웠나요?"}
            aria-label="레시피 의견"
            className="min-w-0 rounded-none border-0 bg-transparent outline-none focus:ring-0 focus:outline-none type-body-2"
          />
          <div className="flex justify-end px-3 pb-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canSend}
              onClick={() => void submitOpinion()}
            >
              보내기
            </Button>
          </div>
        </div>
      ))}
    </section>
  );
}
