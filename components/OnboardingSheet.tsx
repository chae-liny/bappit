"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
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

const SWIPE_DISTANCE = 100; // px
const SWIPE_VELOCITY = 0.5; // px/ms
const SWIPE_EXIT_MS = 200;

/**
 * 아래로 스와이프(터치·마우스 드래그)로 시트를 닫는다.
 * 내부 스크롤 영역([data-scroll-area])이 맨 위일 때 아래로 당기는 경우에만 반응해
 * 내부 스크롤과 충돌하지 않는다.
 */
function useSwipeDown(el: HTMLElement | null, onSwipe: () => void) {
  const onSwipeRef = React.useRef(onSwipe);
  React.useEffect(() => { onSwipeRef.current = onSwipe; });

  React.useEffect(() => {
    if (!el) return;
    let startY = 0;
    let startT = 0;
    let dy = 0;
    let active = false;
    let dragging = false;
    let scroller: HTMLElement | null = null;
    let finished = false;

    const setOffset = (y: number) => {
      el.style.translate = y > 0 ? `0 ${y}px` : "";
    };

    const start = (y: number, target: EventTarget | null) => {
      if (finished) return;
      scroller = target instanceof HTMLElement ? target.closest<HTMLElement>("[data-scroll-area]") : null;
      startY = y;
      startT = performance.now();
      dy = 0;
      active = true;
      dragging = false;
      el.style.transition = "";
    };

    /** 시트를 움직였으면 true(기본 스크롤 차단 필요) */
    const move = (y: number): boolean => {
      if (!active || finished) return false;
      const d = y - startY;
      if (!dragging) {
        // 내부 스크롤이 맨 위가 아니거나 위로 움직이면 스크롤에 맡긴다
        if (d <= 0 || (scroller && scroller.scrollTop > 0)) return false;
        dragging = true;
      }
      dy = Math.max(0, d);
      setOffset(dy);
      return true;
    };

    const end = () => {
      if (!active) return;
      active = false;
      if (!dragging || finished) return;
      dragging = false;
      const elapsed = Math.max(1, performance.now() - startT);
      if (dy >= SWIPE_DISTANCE || (dy > 30 && dy / elapsed >= SWIPE_VELOCITY)) {
        finished = true;
        el.dataset.swiped = "true"; // 종료 애니메이션 대신 현재 위치에서 이어서 내려간다
        el.style.transition = `translate ${SWIPE_EXIT_MS}ms ease-out`;
        el.style.translate = `0 ${el.offsetHeight + 24}px`;
        window.setTimeout(() => onSwipeRef.current(), SWIPE_EXIT_MS);
      } else {
        el.style.transition = `translate ${SWIPE_EXIT_MS}ms ease-out`;
        setOffset(0);
        window.setTimeout(() => { el.style.transition = ""; }, SWIPE_EXIT_MS);
      }
    };

    const onTouchStart = (e: TouchEvent) => start(e.touches[0].clientY, e.target);
    const onTouchMove = (e: TouchEvent) => {
      if (move(e.touches[0].clientY) && e.cancelable) e.preventDefault();
    };
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      if (e.target instanceof HTMLElement && e.target.closest("button")) return;
      start(e.clientY, e.target);
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    };
    const onMouseMove = (e: MouseEvent) => { move(e.clientY); };
    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      end();
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    el.addEventListener("mousedown", onMouseDown);
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
      el.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
  }, [el]);
}

/**
 * 시트를 "화면에 보이는 서비스 영역" 기준으로 배치한다.
 * - 모바일: 컨테이너가 뷰포트 전체 폭이므로 뷰포트 좌우·하단 12px
 * - 데스크톱: 가운데 떠 있는 흰색 서비스 컨테이너의 좌·우·하단 경계에서 12px
 * 컨테이너가 뷰포트보다 길면 뷰포트에 보이는 부분의 하단을 기준으로 한다.
 * Portal로 body에 렌더링되므로 CSS만으로는 컨테이너 크기를 알 수 없어 실제 위치를 측정한다.
 */
const SHEET_GAP = 12;
function useServiceAreaPosition(el: HTMLElement | null) {
  React.useLayoutEffect(() => {
    if (!el) return;
    const container = document.querySelector<HTMLElement>("[data-phone-container]");
    const apply = () => {
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const r = (container ?? document.body).getBoundingClientRect();
      const left = Math.max(r.left, 0);
      const right = Math.min(r.right, vw);
      const top = Math.max(r.top, 0);
      const bottom = Math.min(r.bottom, vh);
      el.style.setProperty("--sheet-left", `${left + SHEET_GAP}px`);
      el.style.setProperty("--sheet-w", `${Math.max(0, right - left - SHEET_GAP * 2)}px`);
      // 컨테이너 하단~뷰포트 하단 거리 + 12px(Safe Area가 더 크면 그 값)
      el.style.setProperty(
        "--sheet-bottom",
        `calc(${Math.max(0, vh - bottom)}px + max(${SHEET_GAP}px, env(safe-area-inset-bottom, 0px)))`,
      );
      el.style.setProperty("--sheet-maxh", `${Math.max(0, Math.min(vh * 0.9, bottom - top - SHEET_GAP * 2))}px`);
    };
    apply();
    window.addEventListener("resize", apply);
    window.visualViewport?.addEventListener("resize", apply);
    const ro = container ? new ResizeObserver(apply) : null;
    if (container) ro?.observe(container);
    return () => {
      window.removeEventListener("resize", apply);
      window.visualViewport?.removeEventListener("resize", apply);
      ro?.disconnect();
    };
  }, [el]);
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
            <Image src="/image/before.png" alt="Before 레시피" fill sizes="160px" className="object-contain" />
          </div>
        </div>
        <div className="w-6 shrink-0 flex items-center justify-center">
          <ArrowRight className="w-4 h-4 text-fg-neutral-tertiary" aria-hidden />
        </div>
        <div className="flex-1 min-w-0">
          <div className="relative aspect-square overflow-hidden rounded-sm">
            <Image src="/image/after.png" alt="After 레시피" fill sizes="160px" className="object-contain" />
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
