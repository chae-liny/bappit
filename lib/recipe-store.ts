import { COOKING_STEPS_VERSION, correctIngredientOcr, isCriticalStepIssue, isStepArray, stepStyleIssues } from "./cooking-steps";
import { RecipeState } from "./types";

// sessionStorage: 현재 세션 (imageDataUrl 포함)
// localStorage:  영구 보존 (imageDataUrl 제외, 30일, 최대 20개)

const LS_PREFIX = "bappit_recipe_";
const SS_KEY = (id: string) => `recipe_${id}`;
const LS_KEY = (id: string) => `${LS_PREFIX}${id}`;
const MAX_ENTRIES = 20;
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const LS_VERSION = "1"; // RecipeState 구조 변경 시 올려서 무효화

interface LSEntry {
  state: Omit<RecipeState, "imageDataUrl">;
  ts: number;
  version: string;
}

function validate(state: RecipeState | Omit<RecipeState, "imageDataUrl">): boolean {
  const s = state as RecipeState;
  if (s.extraction?.cooking_steps_version !== COOKING_STEPS_VERSION) return false;
  // 스타일 이슈(해요체 형식 등)는 허용 — extraction-cache.ts 및 AnalyzingPage와 동일한 기준
  // isCriticalStepIssue는 "step N: " 접두사가 없는 구조적 오류만 critical로 판정하므로
  // stepStyleIssues 출력(모두 "step N: " 접두사)은 항상 non-critical → validate 통과
  if (!isStepArray(s.extraction.steps) || stepStyleIssues(s.extraction.steps).some(isCriticalStepIssue)) return false;
  if (s.verdict) {
    if (!isStepArray(s.verdict.final_steps) || stepStyleIssues(s.verdict.final_steps).some(isCriticalStepIssue)) return false;
  }
  return true;
}

function correctStoredSteps(state: RecipeState): RecipeState {
  const { extraction, verdict } = state;
  return {
    ...state,
    extraction: {
      ...extraction,
      steps: extraction.steps.map((step) => correctIngredientOcr(step, extraction.ingredients)),
    },
    ...(verdict && {
      verdict: {
        ...verdict,
        final_steps: verdict.final_steps.map((step) => correctIngredientOcr(step, verdict.final_ingredients)),
      },
    }),
  };
}

export function saveRecipe(state: RecipeState): void {
  if (typeof window === "undefined") return;

  // sessionStorage — 현재 탭 세션 유지 (imageDataUrl 포함)
  try {
    sessionStorage.setItem(SS_KEY(state.recipeId), JSON.stringify(state));
  } catch { /* ignore */ }

  // localStorage — 영구 보존 (imageDataUrl 제외)
  try {
    const allKeys = Object.keys(localStorage).filter((k) => k.startsWith(LS_PREFIX));
    if (allKeys.length >= MAX_ENTRIES) {
      let oldestKey = allKeys[0];
      let oldestTs = Infinity;
      for (const k of allKeys) {
        try {
          const e: LSEntry = JSON.parse(localStorage.getItem(k) ?? "{}");
          if ((e.ts ?? Infinity) < oldestTs) { oldestTs = e.ts; oldestKey = k; }
        } catch { /* skip */ }
      }
      localStorage.removeItem(oldestKey);
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { imageDataUrl: _img, ...persistable } = state;
    const entry: LSEntry = { state: persistable, ts: Date.now(), version: LS_VERSION };
    localStorage.setItem(LS_KEY(state.recipeId), JSON.stringify(entry));
  } catch { /* ignore */ }
}

export function loadRecipe(recipeId: string): RecipeState | null {
  if (typeof window === "undefined") return null;

  // 1. sessionStorage 우선 — 현재 세션 데이터 (imageDataUrl 있음)
  const ssRaw = sessionStorage.getItem(SS_KEY(recipeId));
  if (ssRaw) {
    try {
      const state = JSON.parse(ssRaw) as RecipeState;
      if (validate(state)) return correctStoredSteps(state);
    } catch { /* fall through */ }
  }

  // 2. localStorage fallback — 이전 세션 데이터 (imageDataUrl 없음)
  const lsRaw = localStorage.getItem(LS_KEY(recipeId));
  if (!lsRaw) return null;
  try {
    const entry: LSEntry = JSON.parse(lsRaw);
    if (entry.version !== LS_VERSION) return null;
    if (Date.now() - entry.ts > MAX_AGE_MS) {
      localStorage.removeItem(LS_KEY(recipeId));
      return null;
    }
    if (!validate(entry.state as RecipeState)) return null;
    return correctStoredSteps(entry.state as RecipeState);
  } catch {
    return null;
  }
}
