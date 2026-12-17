import { COOKING_STEPS_VERSION, correctIngredientOcr, isCriticalStepIssue, isStepArray, stepStyleIssues } from "./cooking-steps";
// 추출 결과 localStorage 캐시
// 보장 범위: 동일 브라우저/기기에서 동일 파일 재업로드 시 → 100% 재사용
// 비보장: 다른 기기, 다른 브라우저, 서버 간 공유

import { ExtractionResult } from "./types";
import { EXTRACT_CACHE_VERSION } from "./ai-config";

const KEY_PREFIX = "bappit_ext_";
const MAX_ENTRIES = 20;
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7일

interface CacheEntry {
  extraction: ExtractionResult;
  ts: number;
  version: string;
}

function storageKey(inputHash: string): string {
  return `${KEY_PREFIX}${inputHash}`;
}

export function getCachedExtraction(inputHash: string): ExtractionResult | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(storageKey(inputHash));
    if (!raw) return null;
    const entry: CacheEntry = JSON.parse(raw);
    // 버전 불일치 → 무효 (프롬프트/스키마 변경 시 자동 무효화)
    if (entry.version !== EXTRACT_CACHE_VERSION) return null;
    // 만료 → 무효
    if (Date.now() - entry.ts > MAX_AGE_MS) {
      localStorage.removeItem(storageKey(inputHash));
      return null;
    }
    if (entry.extraction?.cooking_steps_version !== COOKING_STEPS_VERSION ||
        !isStepArray(entry.extraction.steps) || stepStyleIssues(entry.extraction.steps).some(isCriticalStepIssue)) return null;
    return {
      ...entry.extraction,
      steps: entry.extraction.steps.map((step) => correctIngredientOcr(step, entry.extraction.ingredients)),
    };
  } catch {
    return null;
  }
}

export function setCachedExtraction(inputHash: string, extraction: ExtractionResult): void {
  if (typeof window === "undefined") return;
  try {
    // 최대 항목 초과 시 가장 오래된 항목 제거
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
    const entry: CacheEntry = {
      extraction,
      ts: Date.now(),
      version: EXTRACT_CACHE_VERSION,
    };
    localStorage.setItem(storageKey(inputHash), JSON.stringify(entry));
  } catch {
    // localStorage 용량 초과 또는 비활성화 — 무시
  }
}
