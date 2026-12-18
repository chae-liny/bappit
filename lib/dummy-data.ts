import { COOKING_STEPS_VERSION } from "./cooking-steps";
import { ExtractionResult, Ingredient, VerdictResult } from "./types";

export const DUMMY_EXTRACTION: ExtractionResult = {
  status: "complete",
  title: "팽이버섯 계란덮밥",
  emoji: "🍳",
  intro: "냉장고 속 팽이버섯으로 10분 만에 완성하는 간단 덮밥",
  cook_time: "약 10분",
  serving_size: "1인분",
  cooking_method: "볶음",
  ingredients: [
    {
      id: "i1", name: "팽이버섯", amount: "1봉", category: "main", emoji: "🍄",
      importance: "essential",
      importance_reason: "이 요리의 주재료예요. 팽이버섯 없이는 완성하기 어려워요.",
    },
    {
      id: "i2", name: "달걀", amount: "2개", category: "main", emoji: "🥚",
      importance: "essential",
      importance_reason: "덮밥의 핵심 재료예요. 달걀 없이는 이 요리를 완성하기 어려워요.",
    },
    {
      id: "i3", name: "밥", amount: "1공기", category: "main", emoji: "🍚",
      importance: "essential",
      importance_reason: "덮밥의 기반이 되는 재료예요. 밥 없이는 완성할 수 없어요.",
    },
    {
      id: "i4", name: "식용유", amount: "1큰술", category: "seasoning", emoji: null,
      importance: "substitutable",
      importance_reason: "볶음에 필요한 기름이에요.",
      substitute_info: {
        judgement: "method_change",
        replacements: [],
        guidance: "코팅 팬에 물 2큰술을 넣고 팽이버섯을 익히면 기름 없이도 완성할 수 있어요.",
        taste_note: "기름에 볶았을 때보다 고소한 맛이 줄어들 수 있어요.",
        tool: "코팅 팬",
      },
    },
    {
      id: "i5", name: "진간장", amount: "1큰술", category: "seasoning", emoji: null,
      importance: "substitutable",
      importance_reason: "간을 맞추는 재료예요.",
      substitute_info: {
        judgement: "substitute",
        replacements: [{ name: "소금", amount: "약간" }],
        guidance: "소금으로 간을 맞출 수 있어요. 조금씩 넣으면서 맛을 보며 조절하세요.",
        taste_note: "진간장 특유의 감칠맛은 줄어들 수 있어요.",
        tool: null,
        can_omit: false,
        candidates: [
          {
            priority: 1,
            replacements: [{ name: "소금", amount: "약간" }],
            guidance: "소금으로 간을 맞출 수 있어요. 조금씩 넣으면서 맛을 보며 조절하세요.",
            taste_note: "진간장 특유의 감칠맛은 줄어들 수 있어요.",
          },
          {
            priority: 2,
            replacements: [{ name: "참치액", amount: "1큰술" }],
            guidance: "참치액으로 감칠맛과 짠맛을 보완할 수 있어요. 양을 보며 조절하세요.",
            taste_note: "생선 특유의 향이 느껴질 수 있어요.",
          },
        ],
      },
    },
    {
      id: "i6", name: "굴소스", amount: "1작은술", category: "seasoning", emoji: null,
      importance: "substitutable",
      importance_reason: "감칠맛을 더하는 재료예요.",
      substitute_info: {
        judgement: "substitute",
        replacements: [{ name: "간장", amount: "1/2큰술" }, { name: "설탕", amount: "1/4작은술" }],
        guidance: "간장 1/2큰술에 설탕 1/4작은술을 섞으면 비슷한 짠맛과 단맛을 낼 수 있어요.",
        taste_note: "굴소스 특유의 감칠맛이 약해질 수 있어요.",
        tool: null,
        can_omit: true,
        omit_note: "없으면 감칠맛이 줄어들지만 완성할 수 있어요.",
        candidates: [
          {
            priority: 1,
            replacements: [{ name: "간장", amount: "1/2큰술" }, { name: "설탕", amount: "1/4작은술" }],
            guidance: "간장 1/2큰술에 설탕 1/4작은술을 섞으면 비슷한 짠맛과 단맛을 낼 수 있어요.",
            taste_note: "굴소스 특유의 감칠맛이 약해질 수 있어요.",
          },
          {
            priority: 2,
            replacements: [{ name: "참치액", amount: "1/2작은술" }],
            guidance: "참치액으로 감칠맛을 보완할 수 있어요. 양을 조금씩 가감하면서 맛을 맞춰보세요.",
            taste_note: "굴소스보다 감칠맛이 약하고 생선 향이 날 수 있어요.",
          },
        ],
      },
    },
    {
      id: "i7", name: "알룰로스", amount: "1큰술", category: "seasoning", emoji: null,
      importance: "substitutable",
      importance_reason: "단맛을 더하는 저당 재료예요.",
      substitute_info: {
        judgement: "substitute",
        replacements: [{ name: "설탕", amount: "1큰술" }],
        guidance: "설탕 1큰술로 대체할 수 있어요.",
        taste_note: "당류와 칼로리가 높아져요.",
        tool: null,
        can_omit: true,
        omit_note: "단맛이 빠져 덜 달아지지만 완성할 수 있어요.",
      },
    },
    {
      id: "i8", name: "스리라차", amount: "1작은술", category: "seasoning", emoji: null,
      importance: "substitutable",
      importance_reason: "매콤한 맛을 더하는 재료예요.",
      substitute_info: {
        judgement: "substitute",
        replacements: [{ name: "고추장", amount: "1/2작은술" }],
        guidance: "고추장 1/2작은술로 대체하면 비슷한 매콤한 맛을 낼 수 있어요.",
        taste_note: "고추장 특유의 맛이 더해져요.",
        tool: null,
        can_omit: true,
        omit_note: "매콤한 맛이 없어지지만 완성할 수 있어요.",
      },
    },
    {
      id: "i9", name: "참기름", amount: "1작은술", category: "seasoning", emoji: null,
      importance: "optional",
      importance_reason: "마지막에 더하는 풍미 재료예요.",
      substitute_info: {
        judgement: "optional",
        replacements: [],
        guidance: "생략해도 돼요. 없으면 고소한 향이 약간 줄어들 수 있어요.",
        taste_note: null,
        tool: null,
      },
    },
    {
      id: "i10", name: "통깨", amount: "약간", category: "seasoning", emoji: null,
      importance: "optional",
      importance_reason: "마무리 고명이에요.",
      substitute_info: {
        judgement: "optional",
        replacements: [],
        guidance: "생략해도 완성도에 큰 영향이 없어요.",
        taste_note: null,
        tool: null,
      },
    },
  ],
  cooking_steps_version: COOKING_STEPS_VERSION,
  steps: [
    "팽이버섯의 밑동을 자르고 먹기 좋은 크기로 손질해요.",
    "팬에 식용유를 두르고 팽이버섯을 볶아요.",
    "진간장, 굴소스, 알룰로스, 스리라차를 넣고 섞어요.",
    "풀어 놓은 달걀을 넣고 충분히 익혀요.",
    "밥 위에 올린 뒤 참기름과 통깨를 뿌려 완성해요.",
  ],
  source_tips: [
    "팽이버섯을 충분히 볶아 수분을 날리면 더 맛있어요.",
    "달걀은 약불에서 천천히 익히면 부드럽게 완성돼요.",
  ],
  source: null,
  warnings: [],
};

type ChangeSpec = {
  judgement: VerdictResult["changes"][number]["judgement"];
  replacements: { name: string; amount: string | null; emoji?: string | null }[];
  reason: string;
  difference?: string | null;
  cookingTip?: string | null;
  /** @deprecated use difference */
  taste_note?: string | null;
  tool?: { name: string } | null;
};

// 1차 판정 스펙
const VERDICT_MAP: Record<string, ChangeSpec> = {
  i1: {
    judgement: "essential",
    replacements: [],
    reason: "이 요리의 주재료로, 대체할 방법이 없어요.",
    taste_note: null,
  },
  i2: {
    judgement: "essential",
    replacements: [],
    reason: "덮밥의 핵심 재료로, 없이는 이 요리를 완성하기 어려워요.",
    taste_note: null,
  },
  i3: {
    judgement: "essential",
    replacements: [],
    reason: "덮밥의 기반이 되는 재료로, 대체할 방법이 없어요.",
    taste_note: null,
  },
  i4: {
    // 식용유 → 기름 없이 조리법 변경 (코팅 팬 필요)
    judgement: "method_change",
    replacements: [],
    reason: "기름 없이 조리법을 변경할 수 있어요.",
    cookingTip: "코팅 팬에 물 2큰술을 넣고 팽이버섯을 익히면 돼요.",
    tool: { name: "코팅 팬" },
  },
  i5: {
    // 진간장 → 소금 (단일 대체)
    judgement: "substitute",
    replacements: [{ name: "소금", amount: "약간", emoji: null }],
    reason: "소금으로 간을 맞출 수 있어요.",
    difference: "감칠맛이 줄어들 수 있어요.",
    cookingTip: "조금씩 넣으면서 간을 맞춰요.",
  },
  i6: {
    // 굴소스 → 간장 + 설탕 + 액젓 (조합 대체)
    judgement: "substitute",
    replacements: [
      { name: "간장", amount: "1/2큰술", emoji: null },
      { name: "설탕", amount: "1/4작은술", emoji: null },
      { name: "액젓", amount: "소량", emoji: null },
    ],
    reason: "세 재료 조합으로 비슷한 맛을 낼 수 있어요.",
    difference: "원래보다 감칠맛이 약해질 수 있어요.",
    cookingTip: "섞어서 굴소스 대신 넣어요.",
  },
  i7: {
    // 알룰로스 → 설탕 (단일 대체)
    judgement: "substitute",
    replacements: [{ name: "설탕", amount: "1큰술", emoji: null }],
    reason: "설탕으로 단맛을 보완할 수 있어요.",
    difference: "당류와 칼로리가 높아져요.",
    cookingTip: null,
  },
  i8: {
    // 스리라차 → 고추장 + 식초 (조합 대체)
    judgement: "substitute",
    replacements: [
      { name: "고추장", amount: "1/2작은술", emoji: null },
      { name: "식초", amount: "1/4작은술", emoji: null },
    ],
    reason: "고추장과 식초로 비슷한 맛을 낼 수 있어요.",
    difference: "고추장 특유의 맛이 더해져요.",
    cookingTip: null,
  },
  i9: {
    // 참기름 → 생략 가능
    judgement: "optional",
    replacements: [],
    reason: "마지막에 더하는 풍미 재료예요. 없어도 완성할 수 있지만 고소함이 줄어들어요.",
    taste_note: null,
  },
  i10: {
    // 통깨 → 생략 가능
    judgement: "optional",
    replacements: [],
    reason: "마무리 고명이에요. 없어도 완성도에 큰 영향을 주지 않아요.",
    taste_note: null,
  },
};


export type InlineVerdict = {
  judgement: "essential" | "substitute" | "optional" | "uncertain" | "method_change";
  replacements: { name: string; amount: string | null; emoji?: string | null }[];
  reason: string;
  difference?: string | null;
  cookingTip?: string | null;
  taste_note: string | null;
  tool?: { name: string } | null;
  can_omit?: boolean | null;
  omit_note?: string | null;
  method_change_fallback?: string | null;
};

export function getInlineVerdict(ingredientId: string): InlineVerdict | null {
  const spec = VERDICT_MAP[ingredientId];
  if (!spec) return null;
  return {
    judgement: spec.judgement,
    replacements: spec.replacements,
    reason: spec.reason,
    taste_note: spec.taste_note ?? null,
    tool: spec.tool ?? null,
  };
}

// 실제 AI 추출 재료 기반 inline verdict — substitute_info 우선, 없으면 importance 폴백
export function getInlineVerdictFromIngredient(ing: Ingredient): InlineVerdict | null {
  if (!ing.importance) return null;

  // substitute_info가 있으면 그걸 사용 (추출 단계에서 생성된 구체적 정보)
  if (ing.substitute_info) {
    const si = ing.substitute_info;
    return {
      judgement: si.judgement,
      replacements: si.replacements.map((r) => ({ ...r, emoji: null })),
      reason: si.guidance,
      taste_note: si.taste_note ?? null,
      tool: si.tool ? { name: si.tool } : null,
      can_omit: si.can_omit,
      omit_note: si.omit_note ?? null,
      method_change_fallback: si.method_change_fallback ?? null,
    };
  }

  // 폴백: importance만으로 판정
  const judgementMap: Record<string, InlineVerdict["judgement"]> = {
    essential: "essential",
    substitutable: "substitute",
    optional: "optional",
    uncertain: "uncertain",
  };
  return {
    judgement: judgementMap[ing.importance] ?? "uncertain",
    replacements: [],
    reason: ing.importance_reason ?? "",
    taste_note: null,
    tool: null,
  };
}

export function getDummyVerdict(
  excludedIds: string[],
  baseIngredients?: Ingredient[]
): VerdictResult {
  const sourceIngredients = baseIngredients ?? DUMMY_EXTRACTION.ingredients;

  const changes = excludedIds
    .map((id) => {
      const ing = sourceIngredients.find((i) => i.id === id);
      if (!ing) return null;
      const spec = VERDICT_MAP[id];
      if (spec) {
        return { ingredient_id: id, judgement: spec.judgement, replacements: spec.replacements, reason: spec.reason, difference: spec.difference ?? null, cookingTip: spec.cookingTip ?? null, tool: spec.tool ?? null };
      }
      return { ingredient_id: id, judgement: "optional" as const, replacements: [], reason: "레시피에서 없어도 완성할 수 있는 재료로 판단됐어요.", difference: null, cookingTip: null };
    })
    .filter(Boolean) as VerdictResult["changes"];

  // ── 중복 재료 충돌 감지 ────────────────────────────────────────────────────
  // 굴소스(i6) 대체재에 간장이 포함되고 진간장(i5)이 유지되면 간장 종류 중복 발생
  const oysterExcluded = excludedIds.includes("i6");
  const soyKept        = !excludedIds.includes("i5");
  const aluExcluded    = excludedIds.includes("i7");

  // 간장 흡수: 진간장(기존) + 간장(대체) → 진간장 증량으로 통합
  const soyAbsorbed = oysterExcluded && soyKept;
  // 설탕 통합: 굴소스 대체(1/4작은술) + 알룰로스 대체(1큰술) 동시 발생 시 설탕 중복 → 통합
  const sugarMerged = oysterExcluded && aluExcluded;

  // finalIngredients: 조합 대체 지원 + 중복 재료 통합
  const finalIngredients = sourceIngredients.flatMap((ing) => {
    if (!excludedIds.includes(ing.id)) {
      // 진간장: 굴소스 대체재 간장과 동일 역할 → 증량하여 통합
      if (ing.id === "i5" && soyAbsorbed) {
        return [{ name: ing.name, amount: "1½큰술", category: ing.category, emoji: ing.emoji }];
      }
      return [{ name: ing.name, amount: ing.amount, category: ing.category, emoji: ing.emoji }];
    }
    const change = changes.find((c) => c.ingredient_id === ing.id);
    if (!change) return [{ name: ing.name, amount: ing.amount, category: ing.category, emoji: ing.emoji }];
    if (change.judgement === "optional" || change.judgement === "uncertain" || change.judgement === "essential" || change.judgement === "method_change") return [];
    if (change.judgement === "substitute" && change.replacements.length > 0) {
      let reps = change.replacements;
      // 굴소스 대체 시: 간장→진간장으로 흡수, 설탕→알룰로스 대체와 통합
      if (ing.id === "i6") {
        if (soyAbsorbed) reps = reps.filter((r) => r.name !== "간장");
        if (sugarMerged) reps = reps.filter((r) => r.name !== "설탕");
      }
      if (reps.length === 0) return [];
      const name = reps.map((r) => r.name).join("·");
      const amounts = reps.map((r) => r.amount).filter(Boolean);
      const amount = amounts.length > 0 ? amounts.join("·") : null;
      return [{ name, amount, category: ing.category, emoji: reps[0].emoji ?? null }];
    }
    return [{ name: ing.name, amount: ing.amount, category: ing.category, emoji: ing.emoji }];
  });

  // ── 조리 순서 처리 ──────────────────────────────────────────────────────────
  const oilChange   = changes.find((c) => c.ingredient_id === "i4");
  const soyChange   = changes.find((c) => c.ingredient_id === "i5");
  const oysterChange = changes.find((c) => c.ingredient_id === "i6");
  const aluChange   = changes.find((c) => c.ingredient_id === "i7");
  const sriChange   = changes.find((c) => c.ingredient_id === "i8");
  const sesamChange = changes.find((c) => c.ingredient_id === "i9");
  const sesameChange = changes.find((c) => c.ingredient_id === "i10");

  const finalSteps = DUMMY_EXTRACTION.steps.flatMap((s) => {
    // step 2: 식용유 대체 / 조리법 변경
    if (s === "팬에 식용유를 두르고 팽이버섯을 볶아 주세요.") {
      if (oilChange?.judgement === "method_change") {
        return ["코팅 팬에 물을 조금 넣고 팽이버섯을 익혀 주세요."];
      }
      if (oilChange?.judgement === "substitute" && oilChange.replacements[0]?.name) {
        const oilName = oilChange.replacements[0].name;
        return [`팬에 ${oilName}를 두르고 팽이버섯을 볶아 주세요.`];
      }
      return [s];
    }

    // step 3: 양념 조합 동적 구성
    if (s === "진간장, 굴소스, 알룰로스, 스리라차를 넣고 섞어 주세요.") {
      const seasonings: string[] = [];

      // 진간장
      if (soyChange?.judgement === "substitute" && soyChange.replacements[0]?.name) {
        seasonings.push(soyChange.replacements[0].name);
      } else if (soyChange?.judgement !== "optional" && soyChange?.judgement !== "uncertain") {
        seasonings.push("진간장");
      }

      // 굴소스 (조합 대체 — 흡수·통합된 재료는 별도 추가 불필요)
      if (oysterChange?.judgement === "substitute" && oysterChange.replacements.length > 0) {
        let reps = oysterChange.replacements;
        if (soyAbsorbed) reps = reps.filter((r) => r.name !== "간장");
        if (sugarMerged) reps = reps.filter((r) => r.name !== "설탕");
        if (reps.length > 0) seasonings.push(reps.map((r) => r.name).join(", "));
      } else if (oysterChange?.judgement !== "optional" && oysterChange?.judgement !== "uncertain") {
        seasonings.push("굴소스");
      }

      // 알룰로스
      if (aluChange?.judgement === "substitute" && aluChange.replacements[0]?.name) {
        seasonings.push(aluChange.replacements[0].name);
      } else if (aluChange?.judgement !== "optional" && aluChange?.judgement !== "uncertain") {
        seasonings.push("알룰로스");
      }

      // 스리라차 (조합 대체 가능)
      if (sriChange?.judgement === "substitute" && sriChange.replacements.length > 0) {
        seasonings.push(sriChange.replacements.map((r) => r.name).join(", "));
      } else if (sriChange?.judgement !== "optional" && sriChange?.judgement !== "uncertain") {
        seasonings.push("스리라차");
      }

      if (seasonings.length === 0) return [];
      return [`${seasonings.join(", ")}를 넣고 섞어 주세요.`];
    }

    // step 5: 마무리 (참기름·통깨)
    if (s === "밥 위에 올린 뒤 참기름과 통깨를 뿌려 완성해 주세요.") {
      const omitSesam  = sesamChange?.judgement === "optional" || sesamChange?.judgement === "uncertain";
      const omitSesame = sesameChange?.judgement === "optional" || sesameChange?.judgement === "uncertain";
      if (omitSesam && omitSesame) return ["밥 위에 올려 완성해 주세요."];
      if (omitSesam)  return ["밥 위에 올린 뒤 통깨를 뿌려 완성해 주세요."];
      if (omitSesame) return ["밥 위에 올린 뒤 참기름을 뿌려 완성해 주세요."];
      return [s];
    }

    return [s];
  });

  return {
    changes,
    final_ingredients: finalIngredients,
    final_steps: finalSteps,
    tips: DUMMY_EXTRACTION.source_tips,
    warnings: [],
  };
}
