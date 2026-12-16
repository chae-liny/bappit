/**
 * is_key_ingredient 후처리 공통 규칙
 *
 * 서버(extract/route.ts)와 클라이언트(recipe-utils.ts) 양쪽에서 동일하게 적용.
 * AI가 잘못 분류해도 이 목록에 있는 재료는 메인 재료 카드에 올 수 없다.
 *
 * 대상: 어떤 요리에서도 메인 재료 카드가 될 수 없는 재료
 *   - 물 (조리에 필수지만 대표 재료 아님)
 *   - 소금·후추 등 기본 조미료 단독 표기형만 차단 (복합 표기나 특수 용도 허용)
 */
export const KEY_INGREDIENT_BLOCKLIST = new Set([
  "물",
  "소금",
  "후추",
  "흑후추",
  "백후추",
  "소금·후추",
  "소금, 후추",
]);

export function isKeyIngredientBlocked(name: string): boolean {
  return KEY_INGREDIENT_BLOCKLIST.has(name.trim());
}
