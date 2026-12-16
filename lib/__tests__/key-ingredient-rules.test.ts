import { describe, it, expect } from "vitest";
import { isKeyIngredientBlocked, KEY_INGREDIENT_BLOCKLIST } from "../key-ingredient-rules";
import { selectKeyIngredientIds, patchVerdictWithCanonical } from "../recipe-utils";
import type { Ingredient, VerdictResult } from "../types";

// ── 테스트용 재료 팩토리 ─────────────────────────────────────────────────────
function ing(
  id: string,
  name: string,
  isKey: boolean,
  category: "main" | "seasoning" | "other" = "main",
  importance: Ingredient["importance"] = "essential",
): Ingredient {
  return {
    id,
    name,
    amount: null,
    category,
    emoji: null,
    is_key_ingredient: isKey,
    importance,
    importance_reason: "",
    substitute_info: null,
  };
}

// ── isKeyIngredientBlocked ───────────────────────────────────────────────────
describe("isKeyIngredientBlocked", () => {
  it("물은 항상 차단", () => {
    expect(isKeyIngredientBlocked("물")).toBe(true);
  });

  it("소금·후추 단독 표기 차단", () => {
    expect(isKeyIngredientBlocked("소금")).toBe(true);
    expect(isKeyIngredientBlocked("후추")).toBe(true);
    expect(isKeyIngredientBlocked("흑후추")).toBe(true);
    expect(isKeyIngredientBlocked("소금·후추")).toBe(true);
  });

  it("케첩·된장·카레가루는 차단 안 됨", () => {
    expect(isKeyIngredientBlocked("케첩")).toBe(false);
    expect(isKeyIngredientBlocked("된장")).toBe(false);
    expect(isKeyIngredientBlocked("카레가루")).toBe(false);
    expect(isKeyIngredientBlocked("두반장")).toBe(false);
    expect(isKeyIngredientBlocked("바질페스토")).toBe(false);
  });

  it("양파·대파는 차단 안 됨 (요리에 따라 주재료 가능)", () => {
    expect(isKeyIngredientBlocked("양파")).toBe(false);
    expect(isKeyIngredientBlocked("대파")).toBe(false);
  });

  it("앞뒤 공백 trim 처리", () => {
    expect(isKeyIngredientBlocked("  물  ")).toBe(true);
    expect(isKeyIngredientBlocked("  케첩  ")).toBe(false);
  });
});

// ── selectKeyIngredientIds ───────────────────────────────────────────────────
describe("selectKeyIngredientIds", () => {
  // 나폴리탄: 케첩이 메인 재료, 양파는 하단
  it("나폴리탄 — 파스타면·소시지·케첩 선택, 양파 제외", () => {
    const ingredients = [
      ing("i1", "스파게티면", true),
      ing("i2", "소시지", true),
      ing("i3", "양파", false),
      ing("i4", "케첩", true, "seasoning"),
      ing("i5", "굴소스", false, "seasoning"),
      ing("i6", "물", false),
      ing("i7", "올리브오일", false, "seasoning"),
    ];
    expect(selectKeyIngredientIds(ingredients)).toEqual(["i1", "i2", "i4"]);
  });

  // 된장찌개: 된장이 메인 재료, 양파·대파 제외
  it("된장찌개 — 두부·돼지고기·된장 선택, 양파·대파 제외", () => {
    const ingredients = [
      ing("i1", "두부", true),
      ing("i2", "돼지고기", true),
      ing("i3", "된장", true, "seasoning"),
      ing("i4", "양파", false),
      ing("i5", "대파", false),
      ing("i6", "물", false),
    ];
    expect(selectKeyIngredientIds(ingredients)).toEqual(["i1", "i2", "i3"]);
  });

  // 카레라이스: 카레가루가 메인 재료
  it("카레라이스 — 닭고기·감자·카레가루 선택, 양파 제외", () => {
    const ingredients = [
      ing("i1", "닭고기", true),
      ing("i2", "감자", true),
      ing("i3", "카레가루", true, "seasoning"),
      ing("i4", "양파", false),
      ing("i5", "당근", false),
      ing("i6", "물", false),
    ];
    expect(selectKeyIngredientIds(ingredients)).toEqual(["i1", "i2", "i3"]);
  });

  // 계란찜: 달걀만
  it("계란찜 — 달걀만 선택", () => {
    const ingredients = [
      ing("i1", "달걀", true),
      ing("i2", "물", false),
      ing("i3", "소금", false),
    ];
    expect(selectKeyIngredientIds(ingredients)).toEqual(["i1"]);
  });

  // AI 오류: 물이 is_key_ingredient=true여도 차단
  it("AI가 물을 key로 반환해도 차단", () => {
    const ingredients = [
      ing("i1", "스파게티면", true),
      ing("i2", "물", true),  // AI 오류
      ing("i3", "케첩", true, "seasoning"),
    ];
    expect(selectKeyIngredientIds(ingredients)).toEqual(["i1", "i3"]);
  });

  // AI 오류: 소금이 is_key_ingredient=true여도 차단
  it("AI가 소금을 key로 반환해도 차단", () => {
    const ingredients = [
      ing("i1", "두부", true),
      ing("i2", "소금", true),  // AI 오류
      ing("i3", "된장", true, "seasoning"),
    ];
    expect(selectKeyIngredientIds(ingredients)).toEqual(["i1", "i3"]);
  });

  // 최대 4개 제한
  it("key 재료가 5개 이상이면 앞 4개만 반환", () => {
    const ingredients = [
      ing("i1", "재료1", true),
      ing("i2", "재료2", true),
      ing("i3", "재료3", true),
      ing("i4", "재료4", true),
      ing("i5", "재료5", true),
    ];
    expect(selectKeyIngredientIds(ingredients)).toHaveLength(4);
  });

  // 빈 배열
  it("재료 없으면 빈 배열 반환", () => {
    expect(selectKeyIngredientIds([])).toEqual([]);
  });

  // is_key_ingredient 모두 false면 빈 배열
  it("is_key_ingredient가 모두 false면 빈 배열 반환", () => {
    const ingredients = [
      ing("i1", "스파게티면", false),
      ing("i2", "케첩", false, "seasoning"),
    ];
    expect(selectKeyIngredientIds(ingredients)).toEqual([]);
  });
});

// ── patchVerdictWithCanonical — key 재료 순서 ────────────────────────────────
describe("patchVerdictWithCanonical key 재료 순서", () => {
  // 나폴리탄: canonicalIds = [i1(스파게티면), i2(소시지), i5(케첩)]
  // sortedIngredients(importance 기준): 스파게티면(ess,i1), 케첩(ess,i5), 물(ess,i7), 소시지(subs,i2), 양파(subs,i3)
  // → buildOrderedFinalIngredients가 이 순서를 따르면 케첩이 소시지 앞에 옴
  // → patchVerdictWithCanonical이 canonicalIds 순서로 재배치해야 함

  const baseIngredients: Ingredient[] = [
    // sortedIngredients 순서 (essential → id순, 그 다음 substitutable → id순)
    ing("i1", "스파게티면", true, "main", "essential"),
    ing("i5", "케첩", true, "seasoning", "essential"),
    ing("i7", "물", false, "main", "essential"),
    ing("i2", "소시지", true, "main", "substitutable"),
    ing("i3", "양파", false, "main", "substitutable"),
  ];

  // canonicalIds: rawIngredients(ID순) 기준 → i1, i2, i5
  const canonicalIds = ["i1", "i2", "i5"];

  const makeVerdict = (): VerdictResult => ({
    changes: [],
    final_ingredients: [
      { name: "스파게티면", amount: "100g", category: "main", emoji: "🍝", is_key_ingredient: true },
      { name: "케첩", amount: "3T", category: "seasoning", emoji: null, is_key_ingredient: true },
      { name: "물", amount: "적당량", category: "main", emoji: null, is_key_ingredient: false },
      { name: "소시지", amount: "2개", category: "main", emoji: null, is_key_ingredient: true },
      { name: "양파", amount: "1/2개", category: "main", emoji: null, is_key_ingredient: false },
    ],
    final_steps: [],
    tips: [],
    warnings: [],
  });

  it("보조 재료만 대체·생략 없을 때 — 기존 레시피 순서 유지 (스파게티면→소시지→케첩)", () => {
    const verdict = patchVerdictWithCanonical(makeVerdict(), canonicalIds, baseIngredients, []);
    const keyNames = verdict.final_ingredients
      .filter((fi) => fi.is_key_ingredient)
      .map((fi) => fi.name);
    expect(keyNames).toEqual(["스파게티면", "소시지", "케첩"]);
  });

  it("케첩(canonical)이 보류되고 대체재로 변경 시 — 대체재가 케첩 위치에 표시", () => {
    // 케첩(i5) 제외, 토마토소스로 대체
    const verdictWithSub: VerdictResult = {
      changes: [
        {
          ingredient_id: "i5",
          judgement: "substitute",
          replacements: [{ name: "토마토소스", amount: "3T" }],
          reason: "케첩 대신 토마토소스",
        },
      ],
      final_ingredients: [
        { name: "스파게티면", amount: "100g", category: "main", emoji: "🍝", is_key_ingredient: true },
        { name: "토마토소스", amount: "3T", category: "seasoning", emoji: null, is_key_ingredient: true },
        { name: "물", amount: "적당량", category: "main", emoji: null, is_key_ingredient: false },
        { name: "소시지", amount: "2개", category: "main", emoji: null, is_key_ingredient: true },
        { name: "양파", amount: "1/2개", category: "main", emoji: null, is_key_ingredient: false },
      ],
      final_steps: [],
      tips: [],
      warnings: [],
    };
    const verdict = patchVerdictWithCanonical(verdictWithSub, canonicalIds, baseIngredients, ["i5"]);
    const keyNames = verdict.final_ingredients
      .filter((fi) => fi.is_key_ingredient)
      .map((fi) => fi.name);
    // 순서: 스파게티면(canon0), 소시지(canon1), 토마토소스(canon2 — 케첩 위치)
    expect(keyNames).toEqual(["스파게티면", "소시지", "토마토소스"]);
  });

  it("소시지(canonical) 생략 시 — 나머지 key 재료 상대 순서 유지 (스파게티면→케첩)", () => {
    const verdictWithOmit: VerdictResult = {
      changes: [
        {
          ingredient_id: "i2",
          judgement: "optional",
          replacements: [],
          reason: "소시지 생략",
        },
      ],
      final_ingredients: [
        { name: "스파게티면", amount: "100g", category: "main", emoji: "🍝", is_key_ingredient: true },
        { name: "케첩", amount: "3T", category: "seasoning", emoji: null, is_key_ingredient: true },
        { name: "물", amount: "적당량", category: "main", emoji: null, is_key_ingredient: false },
        { name: "양파", amount: "1/2개", category: "main", emoji: null, is_key_ingredient: false },
      ],
      final_steps: [],
      tips: [],
      warnings: [],
    };
    const verdict = patchVerdictWithCanonical(verdictWithOmit, ["i1", "i5"], baseIngredients, ["i2"]);
    const keyNames = verdict.final_ingredients
      .filter((fi) => fi.is_key_ingredient)
      .map((fi) => fi.name);
    expect(keyNames).toEqual(["스파게티면", "케첩"]);
  });
});

// ── 차단 목록 불변성 ────────────────────────────────────────────────────────
describe("KEY_INGREDIENT_BLOCKLIST 불변성", () => {
  it("물이 항상 포함", () => {
    expect(KEY_INGREDIENT_BLOCKLIST.has("물")).toBe(true);
  });

  it("케첩·된장·카레가루 미포함 유지", () => {
    expect(KEY_INGREDIENT_BLOCKLIST.has("케첩")).toBe(false);
    expect(KEY_INGREDIENT_BLOCKLIST.has("된장")).toBe(false);
    expect(KEY_INGREDIENT_BLOCKLIST.has("카레가루")).toBe(false);
  });
});
