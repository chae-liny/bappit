"use client";

let initialized = false;

export async function initAmplitude() {
  if (initialized || typeof window === "undefined") return;
  const key = process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY;
  if (!key) return;
  const amplitude = await import("@amplitude/analytics-browser");
  amplitude.init(key, { defaultTracking: false });
  initialized = true;
}

export async function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>
) {
  if (typeof window === "undefined") return;
  await initAmplitude();
  const key = process.env.NEXT_PUBLIC_AMPLITUDE_API_KEY;
  if (!key) return;
  const amplitude = await import("@amplitude/analytics-browser");
  amplitude.track(eventName, properties);
}
