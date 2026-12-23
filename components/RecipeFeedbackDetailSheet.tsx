"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Chip } from "@/components/ui/chip";
import { cn } from "@/lib/utils";
import { SERVICE_FEEDBACK_MAX_LENGTH } from "@/lib/feedback-constants";
import { trackMixpanelOnly } from "@/lib/analytics";
import type { RecipeFeedbackRating } from "./RecipeFeedback";

const MAX_CHARS = SERVICE_FEEDBACK_MAX_LENGTH;

const POSITIVE_CHIPS = [
  "간편한 사용법",
  "정확한 재료 인식",
  "유용한 대체 재료",
  "이해하기 쉬운 조리법",
  "한눈에 보이는 레시피",
  "시간 절약",
  "기타",
] as const;

const NEGATIVE_CHIPS = [
  "복잡한 사용 과정",
  "느린 분석 속도",
  "재료 인식 오류",
  "분량 오류",
  "정보 누락",
  "대체 재료가 안 맞음",
  "조리 순서 오류",
  "보기 불편함",
  "기타",
] as const;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rating: RecipeFeedbackRating;
  hasSubstitutes: boolean;
  initialReasons: string[];
  initialOpinion: string;
  onSubmit: (reasons: string[], opinion: string) => Promise<boolean>;
  recipeId?: string;
};

export function RecipeFeedbackDetailSheet({
  open,
  onOpenChange,
  rating,
  hasSubstitutes,
  initialReasons,
  initialOpinion,
  onSubmit,
  recipeId,
}: Props) {
  const [selectedReasons, setSelectedReasons] = useState<string[]>(initialReasons);
  const [opinion, setOpinion] = useState(initialOpinion);
  const [failed, setFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // 열릴 때마다 초기값으로 리셋
  useEffect(() => {
    if (open) {
      setFailed(false);
      setSelectedReasons(initialReasons);
      setOpinion(initialOpinion);
      setSubmitting(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // 모바일 키보드 활성화 시 입력 영역 스크롤
  const keepInputVisible = () => {
    window.requestAnimationFrame(() => {
      const input = textareaRef.current;
      if (!input || document.activeElement !== input) return;
      input.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  };

  useEffect(() => {
    const vp = window.visualViewport;
    vp?.addEventListener("resize", keepInputVisible);
    return () => vp?.removeEventListener("resize", keepInputVisible);
  }, []);

  const chips = (rating === "positive" ? POSITIVE_CHIPS : NEGATIVE_CHIPS).filter(
    (chip) => {
      if (hasSubstitutes) return true;
      return chip !== "유용한 대체 재료" && chip !== "대체 재료가 안 맞음";
    }
  );

  const canSend = !submitting && (selectedReasons.length > 0 || opinion.trim().length > 0);

  function toggleReason(chip: string) {
    setSelectedReasons((prev) => {
      const isSelected = prev.includes(chip);
      const next = isSelected ? prev.filter((r) => r !== chip) : [...prev, chip];
      trackMixpanelOnly("Feedback Chip Toggled", {
        chip_name: chip,
        action: isSelected ? "deselected" : "selected",
        rating,
        chip_count_after: next.length,
        recipe_id: recipeId,
        page: typeof window !== "undefined" ? window.location.pathname : undefined,
      });
      return next;
    });
  }

  async function handleSubmit() {
    if (!canSend) return;
    setFailed(false);
    setSubmitting(true);
    try {
      const success = await onSubmit(selectedReasons, opinion.trim());
      if (success) onOpenChange(false);
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setSubmitting(false);
    }
  }

  const title = rating === "positive" ? "어떤 점이 좋았나요?" : "어떤 점이 아쉬웠나요?";

  return (
    <Dialog open={open} onOpenChange={(value) => { if (!submitting) onOpenChange(value); }}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "flex flex-col gap-0 p-0 overflow-hidden",
          // 모바일: Bottom Sheet (slide-up)
          "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:right-0",
          "max-sm:w-full max-sm:max-w-full max-sm:max-h-[85dvh]",
          "max-sm:translate-x-0 max-sm:translate-y-0",
          "max-sm:rounded-b-none",
          "max-sm:data-open:zoom-in-100 max-sm:data-open:slide-in-from-bottom-4",
          "max-sm:data-closed:zoom-out-100 max-sm:data-closed:slide-out-to-bottom-4",
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-5 pt-5 pb-3 shrink-0">
          <div>
            <DialogTitle className="text-fg-neutral-primary">{title}</DialogTitle>
            <DialogDescription className="type-caption text-fg-neutral-tertiary mt-0.5">
              여러 개를 선택할 수 있어요.
            </DialogDescription>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="닫기"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
            className="-mr-1 shrink-0"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 pb-2 min-h-0">
          {/* 선택 칩 (hug contents, 왼쪽 정렬, 8px gap) */}
          <div className="flex flex-wrap gap-1.5 mb-4">
            {chips.map((chip) => (
              <Chip
                key={chip}
                name={chip}
                size="md"
                isSelected={selectedReasons.includes(chip)}
                onToggle={() => { if (!submitting) toggleReason(chip); }}
              />
            ))}
          </div>

          {/* 서술형 Textarea */}
          <Textarea
            ref={textareaRef}
            readOnly={submitting}
            value={opinion}
            onChange={(e) => setOpinion(e.target.value.slice(0, MAX_CHARS))}
            onFocus={keepInputVisible}
            onInput={keepInputVisible}
            placeholder="더 자세한 의견이 있다면 알려주세요. (선택)"
            aria-label="추가 의견"
            showCount
            maxLength={MAX_CHARS}
            className="type-body-2"
          />
          {failed && (
            <p role="alert" className="type-caption text-fg-critical-contrast mt-2">
              전송을 확인하지 못했어요. 연결 상태를 확인하고 다시 보내주세요.
            </p>
          )}
        </div>

        {/* Footer CTA */}
        <div className="shrink-0 px-5 pt-2 pb-5 max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          <Button
            size="lg"
            variant="brand"
            className="w-full"
            disabled={!canSend}
            loading={submitting}
            onClick={handleSubmit}
          >
            보내기
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
