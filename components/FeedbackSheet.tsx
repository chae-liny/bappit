"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { submitFeedback } from "@/lib/mixpanel";
import { trackMixpanelOnly } from "@/lib/analytics";
import { OPINION_MAX_LENGTH } from "@/lib/feedback-constants";
import { prepareTextForMixpanel } from "@/lib/feedback-utils";
import { useServiceAreaPosition, useSwipeDown } from "@/lib/floating-sheet";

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

  const [contentEl, setContentEl] = useState<HTMLDivElement | null>(null);
  useServiceAreaPosition(contentEl);
  // 전송 중에는 스와이프로 닫지 않는다
  useSwipeDown(submitting ? null : contentEl, () => onOpenChange(false));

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
      // Mixpanel ACK 대기 후 서버 저장 순서 — API 실패가 Mixpanel 전송을 차단하지 않도록
      const textProps = prepareTextForMixpanel(trimmed, "opinion_text");

      await submitFeedback("Service Feedback Submitted", {
        opinion_length: trimmed.length,
        text_length: trimmed.length,
        page: typeof window !== "undefined" ? window.location.pathname : undefined,
        source,
        opinion_id: opinionId,
        ...textProps,
      }, opinionId);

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
    <Dialog open={open} onOpenChange={(value) => { if (!submitting) onOpenChange(value); }}>
      <DialogContent
        ref={setContentEl}
        variant="floating"
        showCloseButton={false}
        aria-describedby={undefined}
        // 열릴 때 키보드가 바로 뜨지 않게 포커스를 시트 자체에 둔다
        onOpenAutoFocus={(e) => { e.preventDefault(); contentEl?.focus(); }}
      >
        {/* Drag Handle */}
        <div aria-hidden className="pointer-events-none absolute top-3 left-1/2 h-1 w-12 -translate-x-1/2 rounded-full bg-bg-neutral-solid" />

        {/* 내용: 작은 화면에서는 이 영역만 스크롤 */}
        <div data-scroll-area className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-8">
          <DialogTitle className="type-heading-2! text-fg-neutral-primary">의견 남기기</DialogTitle>
          <div className="mt-6">
            <Textarea
              ref={textareaRef}
              readOnly={submitting}
              value={text}
              onChange={(e) => {
                opinionIdRef.current = null;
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
        </div>

        {/* CTA: 항상 보이도록 스크롤 영역 밖에 고정 */}
        <div className="shrink-0 px-5 pt-6 pb-5">
          <Button
            type="button"
            variant="brand"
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
