import { describe, expect, it } from "vitest";
import { validateVerdictChangesSemantics } from "../extract-validator";
import type { IngredientChange } from "../types";

const excluded = [
  { id: "i1", name: "굴소스" },
  { id: "i2", name: "진간장" },
  { id: "i3", name: "식용유" },
];

// ── 1. 단일 대체 ──────────────────────────────────────────────────────────────
describe("단일 대체 (single substitute)", () => {
  it("유효한 단일 대체재는 오류 없음", () => {
    const changes = [
      { ingredient_id: "i2", judgement: "substitute", replacements: [{ name: "소금", amount: "약간" }] },
    ];
    expect(validateVerdictChangesSemantics(changes, [{ id: "i2", name: "진간장" }])).toHaveLength(0);
  });
});

// ── 2. 양념 조합 대체 (spice combination) ─────────────────────────────────────
describe("양념 조합 대체 (spice combination)", () => {
  it("조합 대체재가 모두 보유 재료이면 오류 없음", () => {
    const changes = [
      {
        ingredient_id: "i1",
        judgement: "substitute",
        replacements: [{ name: "간장", amount: "1/2큰술" }, { name: "설탕", amount: "1/4작은술" }],
      },
    ];
    expect(validateVerdictChangesSemantics(changes, [{ id: "i1", name: "굴소스" }])).toHaveLength(0);
  });
});

// ── 3. 생략 가능 (omittable) ──────────────────────────────────────────────────
describe("생략 가능 (omittable)", () => {
  it("optional 판정은 replacements가 빈 배열이어도 오류 없음", () => {
    const changes = [
      { ingredient_id: "i3", judgement: "optional", replacements: [] },
    ];
    expect(validateVerdictChangesSemantics(changes, [{ id: "i3", name: "식용유" }])).toHaveLength(0);
  });
});

// ── 4. 없는 재료 목록 외 ID (unknown ingredient) ──────────────────────────────
describe("없는 재료 목록 외 ingredient_id", () => {
  it("excludedIngredients에 없는 ID는 unknown_ingredient 오류", () => {
    const changes = [
      { ingredient_id: "i99", judgement: "substitute", replacements: [{ name: "소금", amount: null }] },
    ];
    const errors = validateVerdictChangesSemantics(changes, [{ id: "i1", name: "굴소스" }]);
    expect(errors).toHaveLength(1);
    expect(errors[0].type).toBe("unknown_ingredient");
  });
});

// ── 5. 순환 대체 (circular substitute) ───────────────────────────────────────
describe("순환 대체 (circular substitute)", () => {
  it("대체재가 다른 없는 재료와 같은 이름이면 circular_substitute 오류", () => {
    // 굴소스의 대체재로 '진간장'을 추천했지만 진간장도 없는 재료
    const changes = [
      { ingredient_id: "i1", judgement: "substitute", replacements: [{ name: "진간장", amount: "1큰술" }] },
    ];
    const errors = validateVerdictChangesSemantics(changes, [
      { id: "i1", name: "굴소스" },
      { id: "i2", name: "진간장" },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0].type).toBe("circular_substitute");
  });

  it("부분 일치 이름도 순환 대체로 감지", () => {
    // '간장'과 '진간장'은 부분 일치
    const changes = [
      { ingredient_id: "i1", judgement: "substitute", replacements: [{ name: "간장", amount: "1큰술" }] },
    ];
    const errors = validateVerdictChangesSemantics(changes, [
      { id: "i1", name: "굴소스" },
      { id: "i2", name: "진간장" },
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0].type).toBe("circular_substitute");
  });
});

// ── 6. 여러 없는 재료 동시 처리 (multiple simultaneous) ──────────────────────
describe("여러 없는 재료 동시 처리", () => {
  it("모든 change가 유효하면 오류 없음", () => {
    const changes = [
      { ingredient_id: "i1", judgement: "substitute", replacements: [{ name: "소금", amount: "약간" }, { name: "설탕", amount: "1/4작은술" }] },
      { ingredient_id: "i2", judgement: "optional", replacements: [] },
      { ingredient_id: "i3", judgement: "method_change", replacements: [] },
    ];
    expect(validateVerdictChangesSemantics(changes, excluded)).toHaveLength(0);
  });

  it("일부 change만 오류가 있어도 모두 감지", () => {
    const changes = [
      { ingredient_id: "i1", judgement: "substitute", replacements: [{ name: "진간장", amount: "1큰술" }] },
      { ingredient_id: "i2", judgement: "optional", replacements: [] },
      { ingredient_id: "i99", judgement: "uncertain", replacements: [] },
    ];
    const errors = validateVerdictChangesSemantics(changes, excluded);
    expect(errors.some((e) => e.type === "circular_substitute")).toBe(true);
    expect(errors.some((e) => e.type === "unknown_ingredient")).toBe(true);
  });
});

// ── 7. 같은 역할 다른 재료 충돌 ───────────────────────────────────────────────
describe("같은 재료를 두 대체재가 중복 사용", () => {
  it("두 change의 대체재가 같은 이름이어도 각자 보유 재료이면 오류 없음", () => {
    // 굴소스와 식용유 둘 다 '소금'을 대체재로 쓸 수 있음 (각자 보유 재료)
    const changes = [
      { ingredient_id: "i1", judgement: "substitute", replacements: [{ name: "소금", amount: "약간" }] },
      { ingredient_id: "i3", judgement: "substitute", replacements: [{ name: "소금", amount: "약간" }] },
    ];
    expect(validateVerdictChangesSemantics(changes, [
      { id: "i1", name: "굴소스" },
      { id: "i3", name: "식용유" },
    ])).toHaveLength(0);
  });
});

// ── 8. AI 응답 필드 누락 ──────────────────────────────────────────────────────
describe("AI 응답 필드 누락 (missing fields)", () => {
  it("difference·cookingTip이 없는 IngredientChange도 오류 없음 (optional fields)", () => {
    const change: IngredientChange = {
      ingredient_id: "i1",
      judgement: "substitute",
      replacements: [{ name: "소금", amount: null }],
      reason: "소금으로 대체할 수 있어요.",
      // difference, cookingTip 미포함 → 하위 호환
    };
    expect(validateVerdictChangesSemantics([change], [{ id: "i1", name: "굴소스" }])).toHaveLength(0);
  });

  it("taste_note만 있고 difference·cookingTip이 없는 구버전 데이터도 타입 호환됨", () => {
    const change: IngredientChange = {
      ingredient_id: "i1",
      judgement: "substitute",
      replacements: [{ name: "소금", amount: null }],
      reason: "소금으로 대체할 수 있어요.",
      taste_note: "감칠맛이 줄어들어요.",
    };
    expect(change.difference).toBeUndefined();
    expect(change.cookingTip).toBeUndefined();
    expect(change.taste_note).toBe("감칠맛이 줄어들어요.");
  });
});

// ── 9. 저장된 레시피 재오픈 (backward compat) ─────────────────────────────────
describe("저장된 레시피 재오픈 (backward compat)", () => {
  it("difference·cookingTip 없는 구버전 IngredientChange는 조건 없이 렌더 가능", () => {
    const oldChange: IngredientChange = {
      ingredient_id: "i1",
      judgement: "substitute",
      replacements: [{ name: "소금", amount: "약간" }],
      reason: "간을 맞출 수 있어요.",
      taste_note: "감칠맛 줄어요.",
    };
    // UI에서 difference·cookingTip 없을 때 taste_note 폴백
    const displayText = oldChange.difference ?? oldChange.taste_note ?? null;
    expect(displayText).toBe("감칠맛 줄어요.");
  });

  it("difference·cookingTip이 있는 신버전은 taste_note를 무시함", () => {
    const newChange: IngredientChange = {
      ingredient_id: "i1",
      judgement: "substitute",
      replacements: [{ name: "소금", amount: "약간" }],
      reason: "간을 맞출 수 있어요.",
      difference: "감칠맛이 줄어들 수 있어요.",
      cookingTip: "조금씩 넣으면서 간을 맞춰요.",
      taste_note: "구버전 데이터",
    };
    // 신버전: difference 우선
    const displayDiff = newChange.difference ?? newChange.taste_note ?? null;
    expect(displayDiff).toBe("감칠맛이 줄어들 수 있어요.");
  });
});
