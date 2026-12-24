"use client";

import type { Mixpanel } from "mixpanel-browser";
import { TRACKING_VERSION, HOME_VERSION, REVIEW_VERSION } from "./analytics-config";

let instance: Mixpanel | null = null;
let initPromise: Promise<Mixpanel | null> | null = null;

function detectEnvironment(): string {
  // Vercel 빌드 시 주입되는 환경 변수를 우선 사용
  const vercelEnv = process.env.NEXT_PUBLIC_VERCEL_ENV;
  if (vercelEnv === "production") return "production";
  if (vercelEnv === "preview") return "preview";
  if (vercelEnv === "development") return "development";
  // 로컬 호스트 폴백
  if (typeof window === "undefined") return "unknown";
  const { hostname } = window.location;
  if (hostname === "localhost" || hostname === "127.0.0.1") return "development";
  if (hostname.endsWith(".vercel.app")) return "preview";
  return "production";
}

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

    const env = detectEnvironment();
    // NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA: Vercel이 빌드 시 자동 주입 (로컬은 "local")
    const commitSha = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA;
    const app_version = commitSha ? commitSha.slice(0, 7) : "local";

    // is_internal: localStorage에 "bappit_internal=true"를 직접 설정한 기기만 true
    // 실제 사용자를 자동으로 internal로 분류하지 않음
    const is_internal = window.localStorage.getItem("bappit_internal") === "true";

    mixpanel.register({
      environment: env,
      app_version,
      tracking_version: TRACKING_VERSION,
      home_version: HOME_VERSION,
      review_version: REVIEW_VERSION,
      is_internal,
    });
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

/** 제출 이벤트는 배치 큐에 들어간 시점이 아니라 수집 응답을 확인한 뒤 완료한다. */
export async function submitFeedback(
  name: "Feedback Submitted" | "Service Feedback Submitted",
  properties: Record<string, unknown>,
  submissionId: string
): Promise<void> {
  const mp = await getInitializedMixpanel();
  if (!mp) throw new Error("Mixpanel unavailable");

  await new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error("Feedback timeout")), 12000);
    try {
      mp.track(name, { ...properties, $insert_id: submissionId }, { send_immediately: true }, (response: unknown) => {
        window.clearTimeout(timeout);
        if (response === 1 || response === "1" ||
            (typeof response === "object" && response !== null &&
             "status" in response && response.status === 1)) {
          resolve();
        } else {
          reject(new Error("Feedback not accepted"));
        }
      });
    } catch (error) {
      window.clearTimeout(timeout);
      reject(error);
    }
  });
}
