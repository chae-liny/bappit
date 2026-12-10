import { IngredientChange, OverallVerdict, ReplacementStatus } from "./types";

export function computeDisplayVerdict(
  changes: IngredientChange[],
  replacementStatus: Record<string, ReplacementStatus>
): OverallVerdict {
  if (changes.some((c) => c.judgement === "essential")) return "추가 재료가 필요해요";
  if (changes.some((c) => c.judgement === "uncertain")) return "레시피를 더 확인해 주세요";

  const hasUnconfirmed = changes.some(
    (c) =>
      c.judgement === "substitute" &&
      c.replacements.some(
        (r) => !replacementStatus[r.name] || replacementStatus[r.name] === "unconfirmed"
      )
  );
  if (hasUnconfirmed) return "대체재를 확인해 주세요";

  return "지금 만들 수 있어요";
}
