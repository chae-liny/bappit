"use client";

import { useEffect, useRef, useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RecipeFeedbackDetailSheet } from "@/components/RecipeFeedbackDetailSheet";
import { trackMixpanelOnly } from "@/lib/analytics";
import { ENABLE_FEEDBACK_TEXT_TRACKING } from "@/lib/feedback-constants";
import { prepareTextForMixpanel } from "@/lib/feedback-utils";
import { cn } from "@/lib/utils";

export type RecipeFeedbackRating = "positive" | "negative";

/** localStorage 세션 키 — 디바이스별 중복 집계 방지용 */
function getSessionKey(): string {
  try {
    const key = "bappit_session";
    let id = localStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "unknown";
  }
}

/** localStorage 저장/로드 헬퍼 */
interface StoredFeedback {
  rating: RecipeFeedbackRating;
  reasons?: string[];
  opinion?: string;
}

function loadStoredFeedback(recipeId: string): StoredFeedback | null {
  try {
    const raw = localStorage.getItem(`recipe_fb_${recipeId}`);
    return raw ? (JSON.parse(raw) as StoredFeedback) : null;
  } catch {
    return null;
  }
}

function saveStoredFeedback(recipeId: string, data: StoredFeedback): void {
  try {
    localStorage.setItem(`recipe_fb_${recipeId}`, JSON.stringify(data));
  } catch {
    // 스토리지 접근 불가 시 무시
  }
}

type RecipeFeedbackProps = {
  recipeId?: string;
  resultId?: string;
  recipeType?: string;
  inputType?: string;
  hasSubstitutes?: boolean;
};

export function RecipeFeedback({
  recipeId,
  resultId,
  recipeType,
  inputType,
  hasSubstitutes = false,
}: RecipeFeedbackProps) {
  const [rating, setRating] = useState<RecipeFeedbackRating | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [savedReasons, setSavedReasons] = useState<string[]>([]);
  const [savedOpinion, setSavedOpinion] = useState("");

  const sectionRef = useRef<HTMLElement>(null);
  const viewedRef = useRef(false);
  const prevRatingRef = useRef<RecipeFeedbackRating | null>(null);
  const feedbackIdRef = useRef<string | null>(null);

  // 마운트 시 localStorage에서 이전 피드백 복원
  useEffect(() => {
    if (!recipeId) return;
    const stored = loadStoredFeedback(recipeId);
    if (stored) {
      setRating(stored.rating);
      prevRatingRef.current = stored.rating;
      setSavedReasons(stored.reasons ?? []);
      setSavedOpinion(stored.opinion ?? "");
    }
  }, [recipeId]);

  // Feedback Viewed 이벤트 (IntersectionObserver)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !viewedRef.current) {
          viewedRef.current = true;
          trackMixpanelOnly("Feedback Viewed", {
            recipe_type: recipeType,
            recipe_id: recipeId,
            result_id: resultId,
            input_type: inputType,
          });
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [recipeId, resultId, recipeType, inputType]);

  async function saveRatingToAPI(newRating: RecipeFeedbackRating) {
    if (!recipeId) return;
    try {
      await fetch("/api/recipe-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rate",
          recipeId,
          resultId,
          rating: newRating,
          sessionKey: getSessionKey(),
        }),
      });
    } catch {
      // 오프라인 등 — 클라이언트 상태는 유지
    }
  }

  function handleRatingClick(newRating: RecipeFeedbackRating) {
    if (rating === newRating) {
      // 같은 버튼 재클릭 → 기존 상세 피드백을 불러와 시트 재오픈
      setSheetOpen(true);
      return;
    }

    // 새 선택 또는 평가 변경 → 새 feedback_id 생성
    const newFeedbackId = crypto.randomUUID();
    feedbackIdRef.current = newFeedbackId;

    // 평가 변경 시 이전 상세 초기화
    if (rating !== null) {
      setSavedReasons([]);
      setSavedOpinion("");
    }

    setRating(newRating);

    // 1차 평가 즉시 저장 (API + localStorage)
    void saveRatingToAPI(newRating);
    if (recipeId) {
      saveStoredFeedback(recipeId, { rating: newRating });
    }

    // 최초 선택 또는 평가 변경 시에만 Mixpanel 이벤트 전송
    const wasRating = prevRatingRef.current;
    if (wasRating !== newRating) {
      prevRatingRef.current = newRating;
      trackMixpanelOnly("Feedback Rating Selected", {
        // 기존 프로퍼티 유지
        rating: newRating,
        recipe_type: recipeType,
        result_id: resultId,
        // 신규 프로퍼티
        feedback_type: newRating,
        feedback_label: newRating === "positive" ? "좋았어요" : "아쉬웠어요",
        feedback_id: newFeedbackId,
        page: typeof window !== "undefined" ? window.location.pathname : undefined,
        input_type: inputType,
        recipe_id: recipeId,
        is_re_selection: wasRating !== null,
        previous_rating: wasRating ?? undefined,
      });
    }

    setSheetOpen(true);
  }

  async function handleDetailSubmit(reasons: string[], opinion: string): Promise<boolean> {
    if (!recipeId || !rating) return false;
    try {
      const res = await fetch("/api/recipe-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "detail",
          recipeId,
          resultId,
          rating,
          reasons,
          opinion,
          sessionKey: getSessionKey(),
        }),
      });
      if (!res.ok) throw new Error();

      // 상세 피드백 state + localStorage 갱신
      setSavedReasons(reasons);
      setSavedOpinion(opinion);
      saveStoredFeedback(recipeId, { rating, reasons, opinion });

      const trimmedOpinion = opinion.trim();
      const textProps: Record<string, unknown> = ENABLE_FEEDBACK_TEXT_TRACKING
        ? prepareTextForMixpanel(trimmedOpinion, "feedback_text")
        : {};

      trackMixpanelOnly("Feedback Submitted", {
        // 기존 프로퍼티 유지
        rating,
        reasons_count: reasons.length,
        has_opinion: trimmedOpinion.length > 0,
        recipe_type: recipeType,
        result_id: resultId,
        // 신규 프로퍼티
        feedback_type: rating,
        feedback_label: rating === "positive" ? "좋았어요" : "아쉬웠어요",
        feedback_chips: reasons,
        chip_count: reasons.length,
        has_chip: reasons.length > 0,
        has_other: reasons.includes("기타"),
        has_text: trimmedOpinion.length > 0,
        text_length: trimmedOpinion.length,
        feedback_id: feedbackIdRef.current ?? undefined,
        page: typeof window !== "undefined" ? window.location.pathname : undefined,
        input_type: inputType,
        recipe_id: recipeId,
        ...textProps,
      });

      toast("의견을 보내주셔서 감사해요.");
      return true;
    } catch {
      return false;
    }
  }

  const BUTTONS = [
    { value: "positive" as const, label: "좋았어요", Icon: ThumbsUp },
    { value: "negative" as const, label: "아쉬웠어요", Icon: ThumbsDown },
  ];

  return (
    <section
      ref={sectionRef}
      className="mt-6  p-4 flex flex-col items-center"
      aria-label="레시피 피드백"
    >
      <p className="type-label text-fg-neutral-primary mb-3 text-center">
        밥핏을 사용해 보니 어땠나요?
      </p>

      {/*
        inline-grid grid-cols-2: 두 버튼이 같은 너비로 자동 결정됨
        더 긴 "아쉬웠어요" 버튼의 콘텐츠 너비를 기준으로 양쪽 동일하게 설정
      */}
      <div className="inline-grid grid-cols-2 gap-2">
        {BUTTONS.map(({ value, label, Icon }) => (
          <Button
            key={value}
            type="button"
            variant={rating === value ? "secondary" : "white"}
            size="md"
            aria-pressed={rating === value}
            onClick={() => handleRatingClick(value)}
            className={cn(
              "whitespace-nowrap gap-2 justify-center",
              rating === value
                ? "border-0 focus-visible:border-0 bg-bg-layer-default text-fg-neutral-primary hover:bg-bg-layer-default active:bg-bg-layer-default shadow-[inset_0_0_0_2px_var(--stroke-brand-solid)]"
                : "border-0"
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </Button>
        ))}
      </div>

      {rating && (
        <RecipeFeedbackDetailSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          rating={rating}
          hasSubstitutes={hasSubstitutes}
          initialReasons={savedReasons}
          initialOpinion={savedOpinion}
          onSubmit={handleDetailSubmit}
          recipeId={recipeId}
        />
      )}
    </section>
  );
}
