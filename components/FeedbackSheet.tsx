"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { trackMixpanelOnly } from "@/lib/analytics";
import { ENABLE_FEEDBACK_TEXT_TRACKING, OPINION_MAX_LENGTH } from "@/lib/feedback-constants";
import { prepareTextForMixpanel } from "@/lib/feedback-utils";

const MAX_CHARS = OPINION_MAX_LENGTH;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source?: string;
};

export function FeedbackSheet({ open, onOpenChange, source = "home" }: Props) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const opinionIdRef = useRef<string | null>(null);

  const canSend = text.trim().length > 0 && !submitting;

  const keepInputVisible = useCallback(() => {
    window.requestAnimationFrame(() => {
      const input = textareaRef.current;
      if (!input || document.activeElement !== input) return;
      input.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }, []);

  useEffect(() => {
    const vp = window.visualViewport;
    vp?.addEventListener("resize", keepInputVisible);
    return () => vp?.removeEventListener("resize", keepInputVisible);
  }, [keepInputVisible]);

  useEffect(() => {
    if (open) {
      trackMixpanelOnly("Feedback Sheet Opened", {
        source,
        page: typeof window !== "undefined" ? window.location.pathname : undefined,
      });
    } else {
      const t = setTimeout(() => {
        setText("");
        setError("");
        opinionIdRef.current = null;
      }, 300);
      return () => clearTimeout(t);
    }
  }, [open, source]);

  async function handleSubmit() {
    const trimmed = text.trim();
    if (!trimmed || submitting) return;

    // 제출 건별 고유 ID — 재시도 시 동일 ID 유지 (중복 전송 방지)
    if (!opinionIdRef.current) {
      opinionIdRef.current = crypto.randomUUID();
    }
    const opinionId = opinionIdRef.current;

    setSubmitting(true);
    setError("");
    try {
      // Mixpanel은 API 성공 여부와 무관하게 먼저 전송 (서버 파일 쓰기 실패로 누락되지 않도록)
      const textProps: Record<string, unknown> = ENABLE_FEEDBACK_TEXT_TRACKING
        ? prepareTextForMixpanel(trimmed, "opinion_text")
        : {};

      trackMixpanelOnly("Service Feedback Submitted", {
        opinion_length: trimmed.length,
        text_length: trimmed.length,
        page: typeof window !== "undefined" ? window.location.pathname : undefined,
        source,
        opinion_id: opinionId,
        ...textProps,
      });

      // 서버 저장 (실패해도 사용자에게는 성공 처리 — API에서도 best-effort 저장)
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, source }),
      }).catch(() => { /* 저장 실패 무시 */ });

      onOpenChange(false);
      toast("소중한 의견 감사합니다.");
    } catch {
      setError("의견을 보내지 못했어요. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          "flex flex-col gap-0 p-0 overflow-hidden",
          // 모바일: Bottom Sheet
          "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:right-0",
          "max-sm:w-full max-sm:max-w-full max-sm:max-h-[85dvh]",
          "max-sm:translate-x-0 max-sm:translate-y-0",
          "max-sm:rounded-b-none",
          // 모바일 애니메이션 (slide-up)
          "max-sm:data-open:zoom-in-100 max-sm:data-open:slide-in-from-bottom-4",
          "max-sm:data-closed:zoom-out-100 max-sm:data-closed:slide-out-to-bottom-4",
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-0 shrink-0">
          <DialogTitle className="text-fg-neutral-primary">의견 남기기</DialogTitle>
          <DialogDescription className="sr-only">서비스 의견 입력</DialogDescription>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="닫기"
            onClick={() => onOpenChange(false)}
            className="-mr-1 shrink-0"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-2 min-h-0">
          <Textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => {
              setText(e.target.value.slice(0, MAX_CHARS));
              setError("");
            }}
            onFocus={keepInputVisible}
            onInput={keepInputVisible}
            placeholder="밥핏을 사용하면서 불편했던 점이나 필요한 기능을 알려주세요."
            aria-label="서비스 의견"
            className="type-body-2 min-h-32"
          />
          <div className="flex items-center justify-between mt-2 min-h-5">
            {error ? (
              <p className="type-caption text-fg-critical-contrast" role="alert">{error}</p>
            ) : (
              <span />
            )}
            <p className={cn(
              "type-caption ml-auto",
              text.length >= MAX_CHARS ? "text-fg-warning-contrast" : "text-fg-neutral-tertiary",
            )}>
              {text.length}/{MAX_CHARS}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-6 pt-2 pb-6 max-sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <Button
            size="lg"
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
