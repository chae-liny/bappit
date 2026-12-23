import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  createLoadingScheduler,
  LOADING_STEPS,
  AUTO_RETRY_WAIT_TEXT,
  AUTO_RETRY_START_TEXT,
  SAMPLE_LOADING_TEXT,
} from "../loading-text-scheduler";

describe("createLoadingScheduler", () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let onText: ReturnType<typeof vi.fn>;
  let scheduler: ReturnType<typeof createLoadingScheduler>;

  beforeEach(() => {
    vi.useFakeTimers();
    onText = vi.fn();
    scheduler = createLoadingScheduler(onText as (text: string) => void);
  });

  afterEach(() => {
    scheduler.clear();
    vi.useRealTimers();
  });

  // ─── 정상 분석 시나리오 ───────────────────────────────────

  it("분석이 2초 이내 완료: 첫 문구만 노출", () => {
    scheduler.start();
    vi.advanceTimersByTime(2000);
    scheduler.clear();
    expect(onText).toHaveBeenCalledTimes(1);
    expect(onText).toHaveBeenCalledWith(LOADING_STEPS[0].text);
  });

  it("분석이 5초 후 완료: 첫·두 번째 문구 노출", () => {
    scheduler.start();
    vi.advanceTimersByTime(5000);
    scheduler.clear();
    expect(onText).toHaveBeenCalledTimes(2);
    expect(onText).toHaveBeenNthCalledWith(1, LOADING_STEPS[0].text);
    expect(onText).toHaveBeenNthCalledWith(2, LOADING_STEPS[1].text);
  });

  it("분석이 10초 후 완료: 세 번째 문구까지 노출", () => {
    scheduler.start();
    vi.advanceTimersByTime(10000);
    scheduler.clear();
    expect(onText).toHaveBeenCalledTimes(3);
    expect(onText).toHaveBeenNthCalledWith(3, LOADING_STEPS[2].text);
  });

  it("15초 이상: 네 번째(장시간) 문구 노출 후 반복 없음", () => {
    scheduler.start();
    vi.advanceTimersByTime(15000);
    expect(onText).toHaveBeenCalledTimes(4);
    expect(onText).toHaveBeenNthCalledWith(4, LOADING_STEPS[3].text);

    // 추가 경과 시간에도 더 이상 호출 없음 (무한 순환 제거 확인)
    vi.advanceTimersByTime(30000);
    expect(onText).toHaveBeenCalledTimes(4);
  });

  // ─── 자동 재시도 ──────────────────────────────────────────

  it("자동 재시도 대기 중 기존 타이머가 문구를 덮어쓰지 않음", () => {
    scheduler.start();
    vi.advanceTimersByTime(2000); // 첫 문구 중
    scheduler.showAutoRetryWait();

    const callCount = onText.mock.calls.length; // start(1) + showAutoRetryWait(1) = 2

    // 원래 3초 타이머(두 번째 문구)가 취소됐으므로 추가 호출 없어야 함
    vi.advanceTimersByTime(5000);
    expect(onText).toHaveBeenCalledTimes(callCount);
    expect(onText).toHaveBeenCalledWith(AUTO_RETRY_WAIT_TEXT);
  });

  it("showAutoRetryWait 후 4초 동안 대기 문구 유지", () => {
    scheduler.start();
    scheduler.showAutoRetryWait();
    vi.advanceTimersByTime(3999);
    // 아직 startAutoRetry 호출 전 → 대기 문구 유지
    const last = onText.mock.calls[onText.mock.calls.length - 1][0];
    expect(last).toBe(AUTO_RETRY_WAIT_TEXT);
  });

  it("자동 재시도 성공: startAutoRetry 직후 재시도 문구 표시", () => {
    scheduler.start();
    scheduler.showAutoRetryWait();
    scheduler.startAutoRetry();
    expect(onText).toHaveBeenCalledWith(AUTO_RETRY_START_TEXT);
  });

  it("자동 재시도 성공: 12초 미만에 완료되면 장시간 문구 없음", () => {
    scheduler.showAutoRetryWait();
    scheduler.startAutoRetry();
    vi.advanceTimersByTime(10000);
    scheduler.clear();
    const texts = onText.mock.calls.map((c: string[]) => c[0]);
    expect(texts).not.toContain(LOADING_STEPS[3].text);
  });

  it("자동 재시도 실패: 12초 초과 시 장시간 대기 문구 표시", () => {
    scheduler.showAutoRetryWait();
    scheduler.startAutoRetry();
    vi.advanceTimersByTime(12000);
    expect(onText).toHaveBeenCalledWith(LOADING_STEPS[3].text);
  });

  // ─── 수동 재시도 ──────────────────────────────────────────

  it("수동 재시도: 이전 타이머 초기화 후 첫 문구부터 재시작", () => {
    scheduler.start();
    vi.advanceTimersByTime(5000); // 두 번째 문구까지 노출

    // 수동 재시도 — 첫 문구로 초기화
    scheduler.start();
    const retryCallIdx = onText.mock.calls.length - 1;
    expect(onText.mock.calls[retryCallIdx][0]).toBe(LOADING_STEPS[0].text);

    // 이전 타이머(t=6000, t=12000)가 취소됐으므로 이후 1초에 추가 호출 없음
    vi.advanceTimersByTime(1000);
    expect(onText.mock.calls.length).toBe(retryCallIdx + 1);

    // 재시작 후 3초 → 두 번째 문구
    vi.advanceTimersByTime(2000);
    expect(onText.mock.calls[onText.mock.calls.length - 1][0]).toBe(LOADING_STEPS[1].text);
  });

  // ─── 클린업 ───────────────────────────────────────────────

  it("clear 후 모든 타이머가 취소되어 추가 문구 없음", () => {
    scheduler.start();
    scheduler.clear();
    vi.runAllTimers();
    // start()의 즉시 호출(1회)만 존재
    expect(onText).toHaveBeenCalledTimes(1);
  });

  it("컴포넌트 언마운트 시나리오: clear 후 이전 문구가 나타나지 않음", () => {
    scheduler.start();
    vi.advanceTimersByTime(2500);
    scheduler.clear(); // 언마운트 시뮬레이션
    vi.advanceTimersByTime(10000);
    // 1회(start 즉시) + 없음
    expect(onText).toHaveBeenCalledTimes(1);
  });

  // ─── 샘플 레시피 ──────────────────────────────────────────

  it("샘플 로딩 문구 상수가 올바른 값", () => {
    expect(SAMPLE_LOADING_TEXT).toBe("샘플 레시피를 준비하고 있어요.");
  });

  it("샘플 모드에서는 스케줄러를 호출하지 않으므로 onText 미호출", () => {
    // 샘플 흐름은 컴포넌트가 toast.loading(SAMPLE_LOADING_TEXT) 직접 호출.
    // 스케줄러는 start()를 호출하지 않으므로 onText 호출 없음.
    vi.advanceTimersByTime(5000);
    expect(onText).not.toHaveBeenCalled();
  });
});
