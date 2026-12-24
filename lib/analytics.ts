"use client";

import { trackEvent as trackAmplitude } from "./amplitude";
import { trackEvent as trackMixpanel } from "./mixpanel";

const pendingViews = new Set<string>();

export async function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>
) {
  // 같은 실행 흐름에서 연속 호출된 화면 조회만 제거한다.
  // 다음 마이크로태스크부터는 같은 레시피의 재방문도 다시 기록한다.
  if (
    (eventName === "Ingredient Review Viewed" || eventName === "Recipe Card Viewed") &&
    typeof properties?.recipe_id === "string"
  ) {
    const key = JSON.stringify([
      eventName, properties.recipe_id, properties.journey_id, properties.entry_source,
      properties.recipe_type, properties.input_type, properties.ingredient_count,
    ]);
    if (pendingViews.has(key)) return;
    pendingViews.add(key);
    queueMicrotask(() => pendingViews.delete(key));
  }

  await Promise.all([
    trackAmplitude(eventName, properties),
    trackMixpanel(eventName, properties),
  ]);
}

/** 페이지 조회 — Mixpanel과 Amplitude 모두 전송 */
export async function trackPageView(pageName: string, properties?: Record<string, unknown>) {
  await trackEvent("Page Viewed", { page: pageName, ...properties });
}

/** Mixpanel 전용 전송 — 사용자 작성 텍스트 등 Amplitude에 보내지 않을 데이터에 사용 */
export async function trackMixpanelOnly(
  eventName: string,
  properties?: Record<string, unknown>
) {
  await trackMixpanel(eventName, properties);
}
