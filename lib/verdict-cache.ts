// verdict(맞춤 레시피) 결과 localStorage 캐시
// 보장 범위: 동일 브라우저/기기에서 동일 입력 + 동일 제외 조건 → 100% 재사용

import { VerdictResult, ReplacementStatus } from "./types";
import { VERDICT_CACHE_VERSION } from "./ai-config";
import { isCriticalStepIssue, isStepArray, stepStyleIssues } from "./cooking-steps";

const KEY_PREFIX = "bappit_verdict_";
const MAX_ENTRIES = 15;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7일

interface CacheEntry {
  verdict: VerdictResult;
  verdictId: string;
  ts: number;
  version: string;
}

/** 동일 입력 + 동일 제외 조건을 식별하는 캐시 키 생성 */
export function buildVerdictCacheKey(
  inputHash: string,
  excludedIds: string[],
  replacementStatus: Record<string, ReplacementStatus>,
): string {
  const sortedExcluded = [...excludedIds].sort().join(",");
  // "unconfirmed"는 verdict에 영향 없음 — have/dont_have만 포함
  const relevantStatus = Object.entries(replacementStatus)
    .filter(([, v]) => v !== "unconfirmed")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${v}`)
    .join("|");
  return `${KEY_PREFIX}${inputHash}_${sortedExcluded}_${relevantStatus}`;
}

export function getCachedVerdict(key: string): { verdict: VerdictResult; verdictId: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry: CacheEntry = JSON.parse(raw);
    if (entry.version !== VERDICT_CACHE_VERSION) return null;
    if (Date.now() - entry.ts > MAX_AGE_MS) {
      localStorage.removeItem(key);
      return null;
    }
    // 조리 단계 구조 검증
    if (!isStepArray(entry.verdict?.final_steps) ||
        stepStyleIssues(entry.verdict.final_steps).some(isCriticalStepIssue)) {
      return null;
    }
    return { verdict: entry.verdict, verdictId: entry.verdictId };
  } catch {
    return null;
  }
}

export function setCachedVerdict(key: string, verdict: VerdictResult, verdictId: string): void {
  if (typeof window === "undefined") return;
  try {
    const allKeys = Object.keys(localStorage).filter((k) => k.startsWith(KEY_PREFIX));
    if (allKeys.length >= MAX_ENTRIES) {
      let oldestKey = allKeys[0];
      let oldestTs = Infinity;
      for (const k of allKeys) {
        try {
          const e: CacheEntry = JSON.parse(localStorage.getItem(k) ?? "{}");
          if ((e.ts ?? Infinity) < oldestTs) { oldestTs = e.ts; oldestKey = k; }
        } catch { /* skip */ }
      }
      localStorage.removeItem(oldestKey);
    }
    const entry: CacheEntry = { verdict, verdictId, ts: Date.now(), version: VERDICT_CACHE_VERSION };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch { /* localStorage 용량 초과 — 무시 */ }
}
