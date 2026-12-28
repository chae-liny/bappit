"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
// 정적 import: 파일이 바뀌면 URL(해시)도 바뀌어 브라우저·이미지 캐시가 옛 이미지를 내주지 않는다
import beforeImage from "@/public/image/before.png";
import afterImage from "@/public/image/after.png";
import { Button } from "@/components/ui/button";
import { useServiceAreaPosition, useSwipeDown } from "@/lib/floating-sheet";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";

export type OnboardingDismissMethod = "backdrop" | "swipe" | "escape";

interface OnboardingSheetProps {
  open: boolean;
  /** '시작하기' CTA */
  onStart: () => void;
  /** CTA 이외의 방법으로 닫을 때 */
  onDismiss: (method: OnboardingDismissMethod) => void;
}

/** 홈에서 옮겨온 Before / After 예시 (바꾼 재료 안내 + 원본 ↔ 변환 비교) */
function BeforeAfterExample() {
  return (
    <div className="rounded-lg bg-bg-layer-basement p-2">
      <div className="mb-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <p className="type-caption text-fg-neutral-secondary shrink-0">바꾼 재료</p>
        <div className="flex items-center gap-1.5">
          <span className="type-caption-strong text-fg-neutral-tertiary line-through decoration-fg-neutral-tertiary">굴소스</span>
          <ArrowRight className="w-3 h-3 text-fg-neutral-tertiary" aria-hidden />
          <span className="type-caption-strong text-fg-neutral-primary">간장 + 액젓 + 설탕</span>
        </div>
      </div>
      <div className="flex items-center">
        <div className="flex-1 min-w-0">
          <div className="relative aspect-square overflow-hidden rounded-sm">
            <Image src={beforeImage} alt="Before 레시피" fill sizes="160px" className="object-contain" />
          </div>
        </div>
        <div className="w-6 shrink-0 flex items-center justify-center">
          <ArrowRight className="w-4 h-4 text-fg-neutral-tertiary" aria-hidden />
        </div>
        <div className="flex-1 min-w-0">
          <div className="relative aspect-square overflow-hidden rounded-sm">
            <Image src={afterImage} alt="After 레시피" fill sizes="160px" className="object-contain" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function OnboardingSheet({ open, onStart, onDismiss }: OnboardingSheetProps) {
  const [contentEl, setContentEl] = React.useState<HTMLDivElement | null>(null);
  // Radix가 ESC·바깥 클릭으로 닫을 때 어떤 방식인지 구분하기 위한 기록
  const methodRef = React.useRef<OnboardingDismissMethod>("backdrop");

  useServiceAreaPosition(contentEl);
  useSwipeDown(contentEl, () => onDismiss("swipe"));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onDismiss(methodRef.current);
      }}
    >
      <DialogContent
        ref={setContentEl}
        variant="floating"
        showCloseButton={false}
        // 열릴 때 포커스를 시트 자체로 옮겨(포커스 트랩은 유지) 시작하기 버튼에 링이 먼저 보이지 않게 한다
        aria-describedby={undefined}
        onOpenAutoFocus={(e) => { e.preventDefault(); contentEl?.focus(); }}
        onEscapeKeyDown={() => { methodRef.current = "escape"; }}
        onPointerDownOutside={() => { methodRef.current = "backdrop"; }}
        onInteractOutside={() => { methodRef.current = "backdrop"; }}
      >
        {/* Drag Handle: 상단 여백 안에 absolute로 배치(top 12px, 하단→타이틀 16px = 스크롤 영역 pt-8) */}
        <div aria-hidden className="pointer-events-none absolute top-3 left-1/2 h-1 w-12 -translate-x-1/2 rounded-full bg-bg-neutral-solid" />

        {/* 내용: 작은 화면에서는 이 영역만 스크롤 */}
        <div data-scroll-area className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-8">
          {/* DialogTitle 기본 type-heading-3보다 우선하도록 ! 사용 (type-* 유틸리티는 cn이 충돌로 인식하지 못함) */}
          <DialogTitle className="type-heading-2! break-keep text-fg-neutral-primary">
            없는 재료는 바꾸거나 빼고<br />나만의 레시피로 정리해드려요
          </DialogTitle>
          <div className="mt-6">
            <BeforeAfterExample />
          </div>
        </div>

        {/* CTA: 항상 보이도록 스크롤 영역 밖에 고정 */}
        <div className="shrink-0 px-5 pt-6 pb-5">
          <Button type="button" variant="brand" size="lg" className="w-full" onClick={onStart}>
            시작하기
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
