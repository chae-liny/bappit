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
    return JSON.parse(raw) as RecipeState;
  } catch {
    return null;
  }
}
