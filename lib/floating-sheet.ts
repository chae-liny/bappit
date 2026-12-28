"use client";

import * as React from "react";

/** Floating Bottom Sheet(DialogContent variant="floating") 공용 동작 */

const SWIPE_DISTANCE = 100; // px
const SWIPE_VELOCITY = 0.5; // px/ms
const SWIPE_EXIT_MS = 200;

/**
 * 아래로 스와이프(터치·마우스 드래그)로 시트를 닫는다.
 * 내부 스크롤 영역([data-scroll-area])이 맨 위일 때 아래로 당기는 경우에만 반응해
 * 내부 스크롤과 충돌하지 않는다.
 */
export function useSwipeDown(el: HTMLElement | null, onSwipe: () => void) {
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
      if (target instanceof HTMLElement && target.closest("textarea, input")) return;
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
export function useServiceAreaPosition(el: HTMLElement | null) {
  React.useLayoutEffect(() => {
    if (!el) return;
    const container = document.querySelector<HTMLElement>("[data-phone-container]");
    const apply = () => {
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      // 서비스 컨테이너가 없으면(Storybook 등) 뷰포트 전체를 기준으로 한다
      const r = container?.getBoundingClientRect() ?? { left: 0, right: vw, top: 0, bottom: vh };
      const left = Math.max(r.left, 0);
      const right = Math.min(r.right, vw);
      const vv = window.visualViewport;
      const top = Math.max(r.top, vv?.offsetTop ?? 0);
      const bottom = Math.min(r.bottom, vv ? vv.offsetTop + vv.height : vh);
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
    window.visualViewport?.addEventListener("scroll", apply);
    const ro = container ? new ResizeObserver(apply) : null;
    if (container) ro?.observe(container);
    return () => {
      window.removeEventListener("resize", apply);
      window.visualViewport?.removeEventListener("resize", apply);
      window.visualViewport?.removeEventListener("scroll", apply);
      ro?.disconnect();
    };
  }, [el]);
}
