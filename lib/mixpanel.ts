"use client";

import type { Mixpanel } from "mixpanel-browser";

let instance: Mixpanel | null = null;
let initPromise: Promise<Mixpanel | null> | null = null;

async function getInitializedMixpanel(): Promise<Mixpanel | null> {
  if (instance) return instance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (typeof window === "undefined") return null;
    const token = process.env.NEXT_PUBLIC_MIXPANEL_TOKEN;
    if (!token) return null;

    const { default: mixpanel } = await import("mixpanel-browser");
    mixpanel.init(token, {
      track_pageview: false,
      persistence: "localStorage",
      debug: process.env.NODE_ENV === "development",
    });
    const env =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
        ? "development"
        : "production";
    mixpanel.register({ environment: env });
    instance = mixpanel;
    return mixpanel;
  })();

  return initPromise;
}

export async function initMixpanel() {
  await getInitializedMixpanel();
}

export async function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>
) {
  const mp = await getInitializedMixpanel();
  if (!mp) return;
  mp.track(eventName, properties);
}

export async function trackPageView(pageName: string, properties?: Record<string, unknown>) {
  await trackEvent("Page Viewed", { page: pageName, ...properties });
}
