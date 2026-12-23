export const LOADING_STEPS: { text: string; delay: number }[] = [
  { text: "레시피를 읽고 있어요.", delay: 0 },
  { text: "재료와 분량을 확인하고 있어요.", delay: 3000 },
  { text: "재료와 조리 방법을 정리하고 있어요.", delay: 6000 },
  { text: "레시피 정리에 시간이 조금 더 걸리고 있어요.", delay: 12000 },
];

export const SAMPLE_LOADING_TEXT = "샘플 레시피를 준비하고 있어요.";
export const AUTO_RETRY_WAIT_TEXT = "요청이 많아 잠시 후 다시 시도할게요.";
export const AUTO_RETRY_START_TEXT = "레시피를 다시 분석하고 있어요.";

const LONG_WAIT_DELAY_MS = 12000;

export type LoadingScheduler = ReturnType<typeof createLoadingScheduler>;

/**
 * 순차 로딩 문구 스케줄러.
 * 타이머 기반으로 각 문구를 한 번씩 노출하며 반복하지 않는다.
 */
export function createLoadingScheduler(onText: (text: string) => void) {
  let timers: ReturnType<typeof setTimeout>[] = [];

  function clear() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  /** 처음부터 순차 노출 시작 (수동 재시도 포함) */
  function start() {
    clear();
    onText(LOADING_STEPS[0].text);
    for (let i = 1; i < LOADING_STEPS.length; i++) {
      const { text, delay } = LOADING_STEPS[i];
      timers.push(setTimeout(() => onText(text), delay));
    }
  }

  /** service_unavailable 감지 — 기존 타이머 중단 후 대기 안내 */
  function showAutoRetryWait() {
    clear();
    onText(AUTO_RETRY_WAIT_TEXT);
  }

  /** 자동 재시도 실제 시작 — 재시도 중 12초 초과 시 장시간 대기 문구 */
  function startAutoRetry() {
    clear();
    onText(AUTO_RETRY_START_TEXT);
    timers.push(
      setTimeout(
        () => onText(LOADING_STEPS[LOADING_STEPS.length - 1].text),
        LONG_WAIT_DELAY_MS,
      ),
    );
  }

  return { start, showAutoRetryWait, startAutoRetry, clear };
}
