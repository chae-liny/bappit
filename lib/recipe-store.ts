import { COOKING_STEPS_VERSION, isStepArray, stepStyleIssues } from "./cooking-steps";
import { RecipeState } from "./types";

const KEY = (id: string) => `recipe_${id}`;

export function saveRecipe(state: RecipeState): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(KEY(state.recipeId), JSON.stringify(state));
  } catch {
    // sessionStorage full — ignore for M1
  }
}

export function loadRecipe(recipeId: string): RecipeState | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(KEY(recipeId));
  if (!raw) return null;
  try {
    const state = JSON.parse(raw) as RecipeState;
    if (state.extraction?.cooking_steps_version !== COOKING_STEPS_VERSION ||
        !isStepArray(state.extraction.steps) || stepStyleIssues(state.extraction.steps).length) return null;
    if (state.verdict && (!isStepArray(state.verdict.final_steps) ||
        stepStyleIssues(state.verdict.final_steps).length)) return null;
    return state;
  } catch {
    return null;
  }
}
