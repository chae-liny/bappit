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
