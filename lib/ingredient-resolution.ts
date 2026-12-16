import type { ReplacementStatus } from "./types";

export type SubstituteResolution = "unconfirmed" | "substitute" | "omit" | "unresolvable" | "uncertain";
export type IngredientCtaResolution = "none" | "ready" | "unconfirmed" | "unresolvable" | "uncertain";

export function isReplacementAvailable(
  replacements: { name: string }[],
  excludedIngredients: { id: string; name: string }[],
  ingredientId: string,
): boolean {
  const normalize = (name: string) => name.trim().replace(/\s+/g, "").toLowerCase();
  return replacements.length > 0 && replacements.every((replacement) =>
    excludedIngredients.every((other) => {
      if (other.id === ingredientId) return true;
      const replacementName = normalize(replacement.name);
      const excludedName = normalize(other.name);
      return !replacementName.includes(excludedName) && !excludedName.includes(replacementName);
    }),
  );
}

export function resolveSubstituteStatus(
  status: ReplacementStatus | undefined,
  canOmit: boolean | null | undefined,
): SubstituteResolution {
  if (status === "have") return "substitute";
  if (status !== "dont_have") return "unconfirmed";
  if (canOmit === true) return "omit";
  if (canOmit === false) return "unresolvable";
  return "uncertain";
}

export function resolveIngredientCta(states: string[]): IngredientCtaResolution {
  if (states.length === 0) return "none";
  if (states.some((state) => ["essential_missing", "failed", "substitute_required"].includes(state))) {
    return "unresolvable";
  }
  if (states.some((state) => ["uncertain", "substitute_uncertain"].includes(state))) {
    return "uncertain";
  }
  if (states.includes("substitute_unconfirmed")) return "unconfirmed";
  return "ready";
}
