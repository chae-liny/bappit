/**
 * 레시피 일관성 유지를 위한 공유 유틸리티
 *
 * - selectKeyIngredientIds: 결정론적 주재료 ID 선정 (canonical 기준)
 * - patchVerdictWithCanonical: verdict final_ingredients의 주재료 여부·순서를 canonical 기반으로 보정
 */

import { Ingredient, FinalIngredient, VerdictResult } from "./types";
import { getIngredientEmoji } from "./emoji-map";

/**
 * 결정론적 주재료 ID 선정.
 * importance + category 점수 기반, 동점 시 원본 순서(idx) 고정.
 * 반환 배열: 주재료 순위 순으로 정렬된 ID 목록.
 */
export function selectKeyIngredientIds(ingredients: Ingredient[]): string[] {
  const scored = ingredients.map((ing, idx) => {
    const catScore = ing.category === "main" ? 3 : ing.category === "other" ? 2 : 0;
    const impScore =
      ing.importance === "essential" ? 4 : ing.importance === "substitutable" ? 2 : 0;
    const aiBonus = ing.is_key_ingredient === true ? 0.5 : 0;
    return { ing, score: catScore + impScore + aiBonus, idx };
  });
  const qualified = scored.filter(
    ({ score, ing }) => score >= 5 || (score >= 4 && ing.is_key_ingredient === true)
  );
  qualified.sort((a, b) => b.score - a.score || a.idx - b.idx);
  return qualified.map(({ ing }) => ing.id);
}

/**
 * verdict.final_ingredients의 is_key_ingredient와 표시 순서를 canonical 기준으로 보정.
 *
 * 보정 내용:
 * 1. is_key_ingredient: AI 판단을 무시하고 canonicalKeyIngredientIds 기반으로 재결정
 *    - 원본 canonical 재료 보유 → true
 *    - canonical 재료의 대체재 → true (역할 계승)
 *    - 그 외 모든 재료 → false
 * 2. 순서: 주재료는 canonical 순서, 일반 재료는 원본 등장 순서 (대체재는 원본 위치에 삽입)
 * 3. 변경 안 된 보유 재료의 emoji: 원본 데이터로 복원
 */
export function patchVerdictWithCanonical(
  verdict: VerdictResult,
  canonicalIds: string[],
  baseIngredients: Ingredient[],
  excludedIds: string[]
): VerdictResult {
  const canonicalSet = new Set(canonicalIds);
  const excludedSet = new Set(excludedIds);

  // 원본 재료 name → Ingredient (빠른 조회)
  const baseByName = new Map<string, Ingredient>();
  baseIngredients.forEach((ing) => baseByName.set(ing.name, ing));

  // 원본 재료 ID → 등장 인덱스 (일반 재료 정렬 기준)
  const baseIdxById = new Map<string, number>();
  baseIngredients.forEach((ing, idx) => baseIdxById.set(ing.id, idx));

  // canonical 재료 중 대체된 것: 대체재 name → canonicalIds 배열 인덱스
  const substitutedCanonicalByRepName = new Map<string, number>();
  for (let ci = 0; ci < canonicalIds.length; ci++) {
    const cid = canonicalIds[ci];
    if (!excludedSet.has(cid)) continue;
    const change = verdict.changes.find((c) => c.ingredient_id === cid);
    if (change?.judgement === "substitute" && change.replacements.length > 0) {
      for (const rep of change.replacements) {
        substitutedCanonicalByRepName.set(rep.name, ci);
      }
    }
  }

  // 1. is_key_ingredient 재보정 + 보유 재료 emoji 복원
  const patched: FinalIngredient[] = verdict.final_ingredients.map((fi) => {
    const baseIng = baseByName.get(fi.name);

    if (baseIng && canonicalSet.has(baseIng.id) && !excludedSet.has(baseIng.id)) {
      // 원본 canonical 재료 보유 → 주재료 유지, emoji 원본으로 복원
      return { ...fi, is_key_ingredient: true, emoji: baseIng.emoji ?? fi.emoji };
    } else if (substitutedCanonicalByRepName.has(fi.name)) {
      // canonical 재료의 대체재 → 주재료 역할 계승, emoji 보장
      return { ...fi, is_key_ingredient: true, emoji: getIngredientEmoji(fi.name, fi.emoji) };
    } else {
      // 비canonical 재료 → 주재료 아님, emoji는 원본 있으면 복원
      return {
        ...fi,
        is_key_ingredient: false,
        emoji: baseIng ? baseIng.emoji ?? null : null,
      };
    }
  });

  // 2. 주재료·일반 재료 분리
  const keyItems = patched.filter((fi) => fi.is_key_ingredient === true);
  const otherItems = patched.filter((fi) => !fi.is_key_ingredient);

  // 3. 주재료 순서: canonicalIds 인덱스 기준
  const getKeyOrder = (fi: FinalIngredient): number => {
    const baseIng = baseByName.get(fi.name);
    if (baseIng && canonicalSet.has(baseIng.id)) {
      return canonicalIds.indexOf(baseIng.id);
    }
    // 대체재: 계승한 canonical 위치
    return substitutedCanonicalByRepName.get(fi.name) ?? 999;
  };
  keyItems.sort((a, b) => getKeyOrder(a) - getKeyOrder(b));

  // 4. 일반 재료 순서: 원본 등장 인덱스 기준 (대체재는 원본 재료 위치에 삽입)
  const getOtherOrder = (fi: FinalIngredient): number => {
    const baseIng = baseByName.get(fi.name);
    if (baseIng) return baseIdxById.get(baseIng.id) ?? 999;
    // 대체재: changes에서 원본 재료의 위치 추적
    for (const change of verdict.changes) {
      if (change.replacements.some((r) => r.name === fi.name)) {
        const origIng = baseIngredients.find((bi) => bi.id === change.ingredient_id);
        if (origIng) return baseIdxById.get(origIng.id) ?? 999;
      }
    }
    return 999;
  };
  otherItems.sort((a, b) => getOtherOrder(a) - getOtherOrder(b));

  return {
    ...verdict,
    final_ingredients: [...keyItems, ...otherItems],
  };
}
