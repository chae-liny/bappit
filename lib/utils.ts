export { cn } from "cn";

// 재료 수량 표시 정제 — 캐시된 과거 데이터에 "null"/"널" 문자열이 남아있는 경우 방어
const _INVALID_AMOUNTS = new Set(["null", "널", "undefined", "없음", "none", "-"]);
export function formatAmount(v: string | null | undefined): string | null {
  if (v === null || v === undefined) return null;
  const s = v.trim();
  return _INVALID_AMOUNTS.has(s.toLowerCase()) || s === "" ? null : s;
}

// 재료 칩에는 핵심 수량만 표시한다. 원본 amount는 레시피 카드와 생성 로직에 그대로 둔다.
const AMOUNT_NUMBER = "(?:\\d+\\s+\\d+\\s*/\\s*\\d+|\\d+\\s*/\\s*\\d+|\\d+(?:[.,]\\d+)?|[¼½¾]|한|두|세|네|반)";
const AMOUNT_RANGE = "(" + AMOUNT_NUMBER + "(?:\\s*[~〜–-]\\s*" + AMOUNT_NUMBER + ")?)";
const AMOUNT_UNIT = "큰술|작은술|티스푼|큰스푼|작은스푼|숟가락|스푼|봉지|줄기|조각|꼬집|공기|리터|kg|mg|g|㎏|㎎|ml|ℓ|L|컵|개|통|모|장|봉|대|쪽|줌|팩|캔|병|알|수저|T|t";
const CHIP_QUANTITY = new RegExp("(?:약\\s*)?" + AMOUNT_RANGE + "\\s*(?:" + AMOUNT_UNIT + ")(?![가-힣A-Za-z])", "i");
const BARE_AMOUNT = new RegExp("^(?:약\\s*)?" + AMOUNT_RANGE + "$");
const MEASURED_SUGGESTION = new RegExp("^" + CHIP_QUANTITY.source + "$", "i");
const CHIP_APPROXIMATE = /(?:^|[\s,])(약간|조금|소량|적당량|취향껏)(?=$|[\s,])/;

function normalizeUnitDisplay(s: string): string {
  return s
    .replace(/큰술|큰스푼/g, "T")
    .replace(/작은술|티스푼|작은스푼/g, "t");
}

function findChipQuantity(segment: string): string | null {
  const quantity = segment.match(CHIP_QUANTITY);
  if (quantity) return normalizeUnitDisplay(quantity[0].trim().replace(/\s+/g, " "));
  const approximate = segment.match(CHIP_APPROXIMATE);
  if (approximate) return approximate[1];
  const bareNumber = segment.trim();
  return /^\d+(?:[.,]\d+)?$/.test(bareNumber) ? bareNumber : null;
}

export { normalizeUnitDisplay };

export function formatChipAmount(value: string | null | undefined): string | null {
  const amount = formatAmount(value);
  if (!amount) return null;

  const outside = amount.split(/[（(]/, 1)[0];
  const primary = findChipQuantity(outside);
  if (primary) return primary;

  for (const match of amount.matchAll(/[（(]([^()（）]*)[)）]/g)) {
    const supplemental = findChipQuantity(match[1]);
    if (supplemental) return supplemental;
  }
  return null;
}

function comparableAmount(value: string): string {
  return value
    .replace(/\s*([/~〜–-])\s*/g, "$1")
    .replace(/\s+/g, " ")
    .replace(/[〜–-]/g, "~")
    .replace(/,/g, ".");
}

// A missing unit can be suggested only when the original numeric quantity is preserved.
export function resolveIngredientSuggestion(
  amount: string | null | undefined,
  suggestion: string | null | undefined,
): string | null {
  const source = formatAmount(amount);
  const bare = source?.split(/[（(]/, 1)[0].trim().match(BARE_AMOUNT);
  if (source && (!bare || CHIP_QUANTITY.test(source))) return null;

  const candidate = formatAmount(suggestion)?.replace(/\s*\*+$/, "");
  const measured = candidate?.match(MEASURED_SUGGESTION);
  if (!measured) {
    return !source && candidate && candidate.match(CHIP_APPROXIMATE)?.[0] === candidate ? candidate : null;
  }
  const quantity = comparableAmount(measured[1]);
  if (bare && comparableAmount(bare[1]) !== quantity) return null;

  const display = normalizeUnitDisplay(measured[0].replace(/\s+/g, " "));
  return display.startsWith("약") || quantity.includes("~") ? display : "약 " + display;
}

export function formatIngredientAmount(
  amount: string | null | undefined,
  suggestion?: string | null,
): string {
  return resolveIngredientSuggestion(amount, suggestion) ?? formatChipAmount(amount) ?? formatAmount(amount) ?? "적당량";
}
