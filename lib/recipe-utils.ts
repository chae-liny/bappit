/**
 * 레시피 일관성 유지를 위한 공유 유틸리티
 *
 * - selectKeyIngredientIds: 결정론적 주재료 ID 선정 (canonical 기준)
 * - patchVerdictWithCanonical: verdict final_ingredients의 주재료 여부·순서를 canonical 기반으로 보정
 */

import { Ingredient, FinalIngredient, VerdictResult } from "./types";
import { getIngredientEmoji } from "./emoji-map";

// 어떤 레시피에서도 메인 재료 카드가 될 수 없는 재료 (AI 오류 방어용, extract/route.ts와 동일)
const KEY_INGREDIENT_BLOCKLIST = new Set(["물", "소금", "후추", "흑후추", "백후추", "소금·후추", "소금, 후추"]);

/**
 * AI 추출 결과의 is_key_ingredient를 기준으로 메인 재료 ID를 선정.
 * importance 기반 점수는 사용하지 않음 (시각적 분류와 기능적 분류 독립).
 * 블랙리스트 재료(물·기본 조미료)는 AI가 true로 반환해도 제외.
 * 반환: 원본 등장 순서 유지, 최대 4개.
 */
export function selectKeyIngredientIds(ingredients: Ingredient[]): string[] {
  return ingredients
    .filter((ing) => ing.is_key_ingredient === true && !KEY_INGREDIENT_BLOCKLIST.has(ing.name.trim()))
    .slice(0, 4)
    .map((ing) => ing.id);
}

/**
 * baseIngredients 순서 기반으로 final_ingredients를 재구성.
 * AI 반환 순서에 의존하지 않고 아래 규칙을 적용:
 * - 보유 재료: 원본 위치에 그대로 (AI 수량 반영)
 * - 대체 재료: 원본 재료 위치에 대체 재료들을 순서대로 삽입
 * - 생략 재료: 건너뜀
 * - 대체 재료가 이미 추가된 경우 중복 생략
 * - AI가 새로 추가한 재료: 맨 뒤에 추가
 */
function buildOrderedFinalIngredients(
  baseIngredients: Ingredient[],
  verdict: VerdictResult,
  excludedIds: string[],
): FinalIngredient[] {
  const excludedSet = new Set(excludedIds);
  const aiFinalByName = new Map(verdict.final_ingredients.map((fi) => [fi.name, fi]));
  const changeById = new Map(verdict.changes.map((c) => [c.ingredient_id, c]));

  const result: FinalIngredient[] = [];
  const addedNames = new Set<string>();

  for (const ing of baseIngredients) {
    const change = changeById.get(ing.id);

    if (excludedSet.has(ing.id)) {
      if (change?.judgement === "substitute" && change.replacements.length > 0) {
        // 대체: 원본 위치에 대체 재료들을 순서대로 삽입
        for (const rep of change.replacements) {
          if (addedNames.has(rep.name)) continue;
          const aiFi = aiFinalByName.get(rep.name);
          result.push(aiFi ?? { name: rep.name, amount: rep.amount, category: ing.category, emoji: null });
          addedNames.add(rep.name);
        }
      } else if (change?.judgement === "optional") {
        // 생략: 건너뜀
      } else {
        // essential·uncertain·method_change 등: AI final에 있으면 원본 위치에 유지
        if (!addedNames.has(ing.name) && aiFinalByName.has(ing.name)) {
          result.push(aiFinalByName.get(ing.name)!);
          addedNames.add(ing.name);
        }
      }
    } else {
      // 보유 재료: 원본 위치 유지 (AI 수량·카테고리 반영)
      if (addedNames.has(ing.name)) continue;
      const aiFi = aiFinalByName.get(ing.name);
      result.push(aiFi ?? { name: ing.name, amount: ing.amount, category: ing.category, emoji: ing.emoji ?? null });
      addedNames.add(ing.name);
    }
  }

  // AI가 새로 추가한 재료 (baseIngredients에 없는 것) — 맨 뒤에 추가
  for (const fi of verdict.final_ingredients) {
    if (!addedNames.has(fi.name)) {
      result.push(fi);
      addedNames.add(fi.name);
    }
  }

  return result;
}

/**
 * verdict.final_ingredients의 is_key_ingredient와 표시 순서를 canonical 기준으로 보정.
 *
 * 보정 내용:
 * 1. 순서: baseIngredients 순서 기반으로 재구성 (AI 반환 순서 불사용)
 *    - 보유 재료: 원본 위치 유지
 *    - 대체 재료: 원본 재료 위치에 삽입 (복수 대체 시 순서대로)
 *    - 생략 재료: 제거
 * 2. is_key_ingredient: AI 판단을 무시하고 canonicalKeyIngredientIds 기반으로 재결정
 *    - 원본 canonical 재료 보유 → true
 *    - canonical 재료의 대체재 → true (역할 계승)
 *    - 그 외 모든 재료 → false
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

  const baseByName = new Map<string, Ingredient>();
  baseIngredients.forEach((ing) => baseByName.set(ing.name, ing));

  // canonical 재료 중 대체된 것: 대체재 name → canonical index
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

  // 1. 순서 재구성 (baseIngredients 기반, AI 순서 불사용)
  const ordered = buildOrderedFinalIngredients(baseIngredients, verdict, excludedIds);

  // 2. is_key_ingredient 재보정 + emoji 복원
  const patched: FinalIngredient[] = ordered.map((fi) => {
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
        emoji: baseIng ? baseIng.emoji ?? null : fi.emoji ?? null,
      };
    }
  });

  return {
    ...verdict,
    final_ingredients: patched,
  };
}
