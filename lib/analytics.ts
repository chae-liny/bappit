"use client";

import { trackEvent as trackAmplitude } from "./amplitude";
import { trackEvent as trackMixpanel } from "./mixpanel";

export async function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>
) {
  await Promise.all([
    trackAmplitude(eventName, properties),
    trackMixpanel(eventName, properties),
  ]);
}

/** Mixpanel 전용 전송 — 사용자 작성 텍스트 등 Amplitude에 보내지 않을 데이터에 사용 */
export async function trackMixpanelOnly(
  eventName: string,
  properties?: Record<string, unknown>
) {
  await trackMixpanel(eventName, properties);
}
