import { ExtractionResult, Ingredient, VerdictResult } from "./types";

export const DUMMY_EXTRACTION: ExtractionResult = {
  status: "complete",
  title: "간단 김치볶음밥",
  emoji: "🍳",
  intro: "냉장고 속 김치로 뚝딱 만드는 한 끼",
  cook_time: "15분",
  serving_size: "1인분",
  cooking_method: "볶음",
  ingredients: [
    {
      id: "i1", name: "밥", amount: "1공기", category: "main", emoji: "🍚",
      importance: "essential",
      importance_reason: "볶음밥의 주재료예요. 밥 없이는 완성할 수 없어요.",
    },
    {
      id: "i2", name: "김치", amount: "1/2컵", category: "main", emoji: "🥬",
      importance: "essential",
      importance_reason: "김치볶음밥의 정체성을 결정하는 재료예요. 없이는 이 요리를 완성하기 어려워요.",
    },
    {
      id: "i3", name: "햄", amount: "80g", category: "main", emoji: "🥩",
      importance: "optional",
      importance_reason: "풍미와 단백질을 더해주지만 없어도 볶음밥을 완성할 수 있어요.",
    },
    {
      id: "i4", name: "달걀", amount: "1개", category: "main", emoji: "🥚",
      importance: "optional",
      importance_reason: "토핑으로 더하는 재료예요. 없어도 볶음밥 자체는 완성돼요.",
    },
    {
      id: "i5", name: "참기름", amount: "1작은술", category: "seasoning", emoji: null,
      importance: "optional",
      importance_reason: "마지막에 더하는 풍미 재료예요. 없어도 완성할 수 있지만 고소함이 줄어들어요.",
    },
    {
      id: "i6", name: "간장", amount: "1큰술", category: "seasoning", emoji: null,
      importance: "substitutable",
      importance_reason: "간을 맞추는 재료로 소금 등으로 대체할 수 있어요.",
    },
    {
      id: "i7", name: "대파", amount: "약간", category: "seasoning", emoji: null,
      importance: "optional",
      importance_reason: "풍미를 더해주지만 없어도 완성도에 큰 영향을 주지 않아요.",
    },
    {
      id: "i8", name: "식용유", amount: "1큰술", category: "seasoning", emoji: null,
      importance: "substitutable",
      importance_reason: "볶음에 필요한 기름으로 버터나 다른 식용 기름으로 대체할 수 있어요.",
    },
  ],
  steps: [
    "팬에 식용유를 두르고 중불로 가열한다.",
    "대파를 넣고 30초간 볶아 향을 낸다.",
    "김치와 햄을 넣고 2~3분간 볶는다.",
    "밥을 넣고 김치와 고루 섞으며 볶는다.",
    "간장을 넣고 볶다가 불을 끄기 직전 참기름을 두른다.",
    "달걀 프라이를 올려 완성한다.",
  ],
  source_tips: [
    "김치 국물을 조금 넣으면 더 맛있어요",
    "냉밥을 쓰면 더 잘 볶아져요",
  ],
  source: "Instagram @delicious_home",
  warnings: [],
};

type ChangeSpec = {
  judgement: VerdictResult["changes"][number]["judgement"];
  replacements: { name: string; amount: string | null; emoji?: string | null }[];
  reason: string;
  taste_note?: string | null;
};

// 1차 판정 스펙 (우선순위: 생략 → 기존 재료 활용 → 신규 대체재 → 불가)
const VERDICT_MAP: Record<string, ChangeSpec> = {
  i1: {
    judgement: "essential",
    replacements: [],
    reason: "볶음밥의 주재료로, 대체할 방법이 없어요.",
    taste_note: null,
  },
  i2: {
    judgement: "essential",
    replacements: [],
    reason: "김치볶음밥의 핵심 재료로, 없이는 이 요리를 완성하기 어려워요.",
    taste_note: null,
  },
  i3: {
    judgement: "optional",
    replacements: [],
    reason: "없어도 볶음밥을 완성할 수 있어요. 단백질이 아쉽다면 달걀만으로도 충분해요.",
    taste_note: null,
  },
  i4: {
    judgement: "optional",
    replacements: [],
    reason: "토핑으로 더하는 재료예요. 없어도 볶음밥 자체는 완성돼요.",
    taste_note: null,
  },
  i5: {
    judgement: "optional",
    replacements: [],
    reason: "마지막에 더하는 풍미 재료예요. 없어도 완성할 수 있지만 고소함이 줄어들어요.",
    taste_note: null,
  },
  i6: {
    judgement: "substitute",
    replacements: [{ name: "소금", amount: "약간", emoji: null }],
    reason: "간을 맞추는 재료로, 소금으로 조절할 수 있어요. 양을 조금씩 가감하며 넣어 주세요.",
    taste_note: "간장 특유의 깊은 맛은 줄어들 수 있어요.",
  },
  i7: {
    judgement: "optional",
    replacements: [],
    reason: "풍미를 더해주지만 없어도 완성도에 큰 영향을 주지 않아요.",
    taste_note: null,
  },
  i8: {
    judgement: "substitute",
    replacements: [{ name: "버터", amount: "1/2큰술", emoji: null }],
    reason: "볶음에 필요한 기름으로, 버터로 대체할 수 있어요.",
    taste_note: "버터는 연기점이 낮으니 중약불에서 볶아 주세요.",
  },
};

// 재판정 스펙 (1차 대체재를 갖고 있지 않을 때)
const RETRIAL_VERDICT_MAP: Record<string, ChangeSpec> = {
  i6: {
    // 소금도 없는 경우 → 판단 불가
    judgement: "uncertain",
    replacements: [],
    reason: "다른 적절한 대체재를 찾기 어려워요. 간장이나 소금을 준비해 주세요.",
    taste_note: null,
  },
  i8: {
    // 버터도 없는 경우 → 판단 불가
    judgement: "uncertain",
    replacements: [],
    reason: "다른 적절한 조리 기름을 찾기 어려워요. 식용유나 버터를 준비해 주세요.",
    taste_note: null,
  },
};

export type InlineVerdict = {
  judgement: "essential" | "substitute" | "optional" | "uncertain";
  replacements: { name: string; amount: string | null; emoji?: string | null }[];
  reason: string;
  taste_note: string | null;
};

// 재료를 제외했을 때 즉시 보여줄 인라인 판정 (API 호출 없이 로컬에서 계산)
export function getInlineVerdict(
  ingredientId: string,
  excludedReplacements: string[] = []
): InlineVerdict | null {
  const isRetrial = excludedReplacements.length > 0;

  if (isRetrial && RETRIAL_VERDICT_MAP[ingredientId]) {
    const spec = RETRIAL_VERDICT_MAP[ingredientId];
    return {
      judgement: spec.judgement,
      replacements: spec.replacements,
      reason: spec.reason,
      taste_note: spec.taste_note ?? null,
    };
  }

  const spec = VERDICT_MAP[ingredientId];
  if (!spec) return null;

  const filteredReplacements = spec.replacements.filter(
    (r) => !excludedReplacements.includes(r.name)
  );

  if (spec.judgement === "substitute" && filteredReplacements.length === 0) {
    return {
      judgement: "uncertain",
      replacements: [],
      reason: "다른 적절한 대체재를 찾기 어려워요. 필요한 재료를 준비해 주세요.",
      taste_note: null,
    };
  }

  return {
    judgement: spec.judgement,
    replacements: filteredReplacements,
    reason: spec.reason,
    taste_note: spec.taste_note ?? null,
  };
}

export function getDummyVerdict(
  excludedIds: string[],
  excludedReplacements: string[] = [],
  baseIngredients?: Ingredient[]
): VerdictResult {
  const isRetrial = excludedReplacements.length > 0;
  const sourceIngredients = baseIngredients ?? DUMMY_EXTRACTION.ingredients;

  const changes = excludedIds
    .map((id) => {
      const ing = sourceIngredients.find((i) => i.id === id);
      if (!ing) return null;

      // 재판정: 1차 대체재가 모두 없어요 처리된 경우
      if (isRetrial && RETRIAL_VERDICT_MAP[id]) {
        const retrialSpec = RETRIAL_VERDICT_MAP[id];
        return {
          ingredient_id: id,
          judgement: retrialSpec.judgement,
          replacements: retrialSpec.replacements,
          reason: retrialSpec.reason,
          taste_note: retrialSpec.taste_note ?? null,
        };
      }

      const spec = VERDICT_MAP[id];
      if (spec) {
        const filteredReplacements = spec.replacements.filter(
          (r) => !excludedReplacements.includes(r.name)
        );
        // 대체재가 모두 필터링된 경우 → 판단 불가
        if (spec.judgement === "substitute" && filteredReplacements.length === 0) {
          return {
            ingredient_id: id,
            judgement: "uncertain" as const,
            replacements: [],
            reason: "다른 적절한 대체재를 찾기 어려워요. 필요한 재료를 준비해 주세요.",
            taste_note: null,
          };
        }
        return {
          ingredient_id: id,
          judgement: spec.judgement,
          replacements: filteredReplacements,
          reason: spec.reason,
          taste_note: spec.taste_note ?? null,
        };
      }

      // VERDICT_MAP에 없는 재료: 생략 가능으로 처리
      return {
        ingredient_id: id,
        judgement: "optional" as const,
        replacements: [],
        reason: "레시피에서 없어도 완성할 수 있는 재료로 판단됐어요.",
        taste_note: null,
      };
    })
    .filter(Boolean) as VerdictResult["changes"];

  const finalIngredients = sourceIngredients
    .filter((ing) => {
      if (!excludedIds.includes(ing.id)) return true;
      const change = changes.find((c) => c.ingredient_id === ing.id);
      // essential: 맞춤 불가이므로 그대로 유지 / optional·uncertain: 생략
      return (
        change?.judgement !== "optional" &&
        change?.judgement !== "uncertain" &&
        change?.judgement !== "essential"
      );
    })
    .map((ing) => {
      const change = changes.find((c) => c.ingredient_id === ing.id);
      if (change?.judgement === "substitute" && change.replacements.length > 0) {
        return {
          name: change.replacements[0].name,
          amount: change.replacements[0].amount,
          category: ing.category,
          emoji: change.replacements[0].emoji ?? null,
        };
      }
      return { name: ing.name, amount: ing.amount, category: ing.category, emoji: ing.emoji };
    });

  const hamChange = changes.find((c) => c.ingredient_id === "i3");
  const eggChange = changes.find((c) => c.ingredient_id === "i4");
  const sesamChange = changes.find((c) => c.ingredient_id === "i5");
  const soyChange = changes.find((c) => c.ingredient_id === "i6");
  const papaChange = changes.find((c) => c.ingredient_id === "i7");
  const oilChange = changes.find((c) => c.ingredient_id === "i8");

  const finalSteps = DUMMY_EXTRACTION.steps.flatMap((s) => {
    // 단계 전체 제거
    if (papaChange?.judgement === "optional" && s === "대파를 넣고 30초간 볶아 향을 낸다.") return [];
    if (eggChange?.judgement === "optional" && s === "달걀 프라이를 올려 완성한다.") return [];

    // 간장+참기름 단계: 원본 텍스트로 판별하여 한번에 처리
    if (s === "간장을 넣고 볶다가 불을 끄기 직전 참기름을 두른다.") {
      const soyName =
        soyChange?.judgement === "substitute" && soyChange.replacements[0]?.name
          ? soyChange.replacements[0].name
          : null;
      const omitSesam = sesamChange?.judgement === "optional";
      if (soyName && omitSesam) return [`${soyName}으로 간을 맞추며 볶는다.`];
      if (soyName) return [`${soyName}으로 간을 맞추고 볶다가 불을 끄기 직전 참기름을 두른다.`];
      if (omitSesam) return ["간장을 넣고 볶는다."];
      return [s];
    }

    let step = s;

    // 햄 생략
    if (hamChange?.judgement === "optional") {
      step = step.replace("김치와 햄", "김치");
    }

    // 식용유 대체 (버터이면 열에 맞게 중약불로)
    if (oilChange?.judgement === "substitute" && oilChange.replacements[0]?.name) {
      const oilName = oilChange.replacements[0].name;
      step = step.replace("식용유", oilName);
      if (oilName === "버터") step = step.replace("중불", "중약불");
    }

    return [step];
  });

  return {
    changes,
    final_ingredients: finalIngredients,
    final_steps: finalSteps,
    tips: DUMMY_EXTRACTION.source_tips,
    warnings: [],
  };
}
