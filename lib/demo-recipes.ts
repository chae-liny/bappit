/**
 * 사전 등록 예시 레시피 — 초간단 원팬 나폴리탄
 *
 * SHA-256 해시 기반으로 업로드된 이미지가 사전 등록 이미지와 일치하는지 확인합니다.
 * 일치하면 Gemini API 호출 없이 아래의 검증된 데이터를 반환합니다.
 *
 * 새 예시 레시피 추가 방법:
 *   1. 이미지를 public/demo/ 에 복사
 *   2. `shasum -a 256 <파일>` 으로 해시 계산
 *   3. DEMO_RECIPES 배열에 항목 추가
 */

import type { ExtractionResult, Ingredient, SubstituteInfo, VerdictResult, IngredientChange, FinalIngredient, ReplacementStatus } from "./types";

export interface DemoRecipeData {
  /** 원본 이미지의 SHA-256 해시 (추가 등록 해시) */
  hashes: string[];
  /** public/demo/ 경로 */
  imagePath: string;
  extraction: ExtractionResult;
}

// ─── 헬퍼 ───────────────────────────────────────────────────────────────────

function hasBatchimLast(word: string): boolean {
  if (!word) return false;
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xAC00 || code > 0xD7A3) return false;
  return (code - 0xAC00) % 28 !== 0;
}

function eulReul(word: string) { return hasBatchimLast(word) ? "을" : "를"; }
function waGwa(word: string) { return hasBatchimLast(word) ? "과" : "와"; }

// ─── 나폴리탄 단계 빌더 ──────────────────────────────────────────────────────

function buildNapolitanaStep0(opts: {
  sausage: string;   // "소시지" (original) | 대체재 이름
  garlic: boolean;   // true = 편마늘 포함
  oil: string;       // "올리브오일" (original) | 대체재 이름
}): string {
  const { sausage, garlic, oil } = opts;
  const oilEul = eulReul(oil);
  if (garlic) {
    const meatConn = waGwa(sausage);
    return `팬에 ${oil}${oilEul} 두르고 어슷 썬 ${sausage}${meatConn} 편마늘을 노릇하게 볶아요.`;
  }
  const meatEul = eulReul(sausage);
  return `팬에 ${oil}${oilEul} 두르고 어슷 썬 ${sausage}${meatEul} 노릇하게 볶아요.`;
}

function buildNapolitanaStep3(oystersauceStatus: "original" | "substitute" | "omit"): string {
  if (oystersauceStatus === "substitute") {
    return "면이 익으면 케첩, 진간장 1/2큰술, 멸치액젓 1/4작은술, 설탕 1/2작은술을 넣고 잘 볶아요.";
  }
  if (oystersauceStatus === "omit") {
    return "면이 익으면 케첩을 넣고 잘 볶아요.";
  }
  return "면이 익으면 케첩과 굴소스를 넣고 잘 볶아요.";
}

function buildNapolitanaStep5(opts: { pepper: boolean; parmesan: boolean }): string | "" {
  const { pepper, parmesan } = opts;
  if (!pepper && !parmesan) return "";
  if (pepper && !parmesan) return "후추를 갈아 넣어요.";
  if (!pepper && parmesan) return "파마산 치즈를 취향껏 뿌려요.";
  return "후추를 갈아 넣고 파마산 치즈를 취향껏 뿌려요.";
}

// ─── 나폴리탄 추출 데이터 ────────────────────────────────────────────────────

const OYSTER_SAUCE_SUBSTITUTE_INFO: SubstituteInfo = {
  judgement: "substitute",
  replacements: [
    { name: "진간장", amount: "1/2큰술" },
    { name: "멸치액젓", amount: "1/4작은술" },
    { name: "설탕", amount: "1/2작은술" },
  ],
  candidates: [
    {
      priority: 1,
      replacements: [
        { name: "진간장", amount: "1/2큰술" },
        { name: "멸치액젓", amount: "1/4작은술" },
        { name: "설탕", amount: "1/2작은술" },
      ],
      guidance: "세 재료를 섞어 굴소스 대신 넣어요. 굴소스 특유의 감칠맛은 약해질 수 있으니 간을 보면서 조금씩 넣어요.",
      taste_note: null,
    },
  ],
  guidance: "세 재료를 섞어 굴소스 대신 넣어요. 굴소스 특유의 감칠맛은 약해질 수 있으니 간을 보면서 넣어요.",
  taste_note: null,
  tool: null,
  can_omit: null,
  omit_note: null,
  method_change_fallback: null,
};

const NAPOLITANA_EXTRACTION: ExtractionResult = {
  status: "complete",
  title: "초간단 원팬 나폴리탄",
  emoji: "🍝",
  intro: null,
  cook_time: "약 15분",
  serving_size: "1인분",
  cooking_method: "원팬",
  ingredients: [
    {
      id: "i1",
      name: "스파게티면",
      amount: "100g",
      suggested_amount: null,
      category: "main",
      emoji: "🍝",
      is_key_ingredient: true,
      importance: "essential",
      importance_reason: "파스타의 핵심 재료로, 이 재료 없이는 나폴리탄 파스타를 완성할 수 없어요.",
      substitute_info: null,
    },
    {
      id: "i2",
      name: "소시지",
      amount: "150g",
      suggested_amount: null,
      category: "main",
      emoji: "🌭",
      is_key_ingredient: true,
      importance: "substitutable",
      importance_reason: "나폴리탄의 메인 단백질 재료예요. 다른 단백질 재료로 대체할 수 있어요.",
      substitute_info: {
        judgement: "substitute",
        replacements: [{ name: "햄", amount: "150g" }],
        candidates: [
          {
            priority: 1,
            replacements: [{ name: "햄", amount: "150g" }],
            guidance: "햄을 비슷한 크기로 잘라 소시지와 같은 방법으로 볶아요. 소시지보다 덜 짤 수 있어요.",
            taste_note: null,
          },
          {
            priority: 2,
            replacements: [{ name: "베이컨", amount: "100g" }],
            guidance: "베이컨을 한 입 크기로 잘라 넣어요. 기름이 많이 나오니 올리브오일을 절반으로 줄여요.",
            taste_note: null,
          },
        ],
        guidance: "햄이나 베이컨으로 대체해도 나폴리탄의 기본 맛은 유지돼요.",
        taste_note: null,
        tool: null,
        can_omit: false,
        omit_note: null,
        method_change_fallback: null,
      },
    },
    {
      id: "i3",
      name: "편마늘",
      amount: "5~6쪽",
      suggested_amount: null,
      category: "seasoning",
      emoji: null,
      is_key_ingredient: false,
      importance: "optional",
      importance_reason: "볶음 풍미를 더해주는 향신 재료예요.",
      substitute_info: {
        judgement: "optional",
        replacements: [],
        candidates: [],
        guidance: "생략해도 소시지와 케첩 맛으로 충분히 맛있어요.",
        taste_note: null,
        tool: null,
        can_omit: true,
        omit_note: "생략하면 마늘 향이 줄어들지만 전체적인 완성도에 큰 영향이 없어요.",
        method_change_fallback: null,
      },
    },
    {
      id: "i4",
      name: "양파",
      amount: "1/2개",
      suggested_amount: null,
      category: "main",
      emoji: null,
      is_key_ingredient: false,
      importance: "optional",
      importance_reason: "단맛과 식감을 더해주는 채소예요.",
      substitute_info: {
        judgement: "optional",
        replacements: [],
        candidates: [],
        guidance: "생략해도 케첩의 단맛으로 충분해요.",
        taste_note: null,
        tool: null,
        can_omit: true,
        omit_note: "생략하면 단맛과 식감이 줄어들지만 나폴리탄의 핵심 맛은 유지돼요.",
        method_change_fallback: null,
      },
    },
    {
      id: "i5",
      name: "올리브오일",
      amount: "1T",
      suggested_amount: "약 1큰술",
      category: "seasoning",
      emoji: null,
      is_key_ingredient: false,
      importance: "substitutable",
      importance_reason: "소시지와 마늘을 볶는 데 사용하는 조리용 기름이에요.",
      substitute_info: {
        judgement: "substitute",
        replacements: [{ name: "식용유", amount: "1큰술" }],
        candidates: [
          {
            priority: 1,
            replacements: [{ name: "식용유", amount: "1큰술" }],
            guidance: "식용유를 같은 양으로 사용해요. 볶음에는 차이가 없어요.",
            taste_note: null,
          },
        ],
        guidance: "식용유를 같은 양으로 사용해요. 볶음에는 차이가 없어요.",
        taste_note: null,
        tool: null,
        can_omit: false,
        omit_note: null,
        method_change_fallback: null,
      },
    },
    {
      id: "i6",
      name: "물",
      amount: "500ml",
      suggested_amount: null,
      category: "other",
      emoji: null,
      is_key_ingredient: false,
      importance: "essential",
      importance_reason: "면을 익히는 데 필요한 조리 액체예요. 원팬 조리에서 물이 없으면 면이 익지 않아요.",
      substitute_info: null,
    },
    {
      id: "i7",
      name: "케첩",
      amount: "3T",
      suggested_amount: "약 3큰술",
      category: "seasoning",
      emoji: "🥣",
      is_key_ingredient: true,
      importance: "essential",
      importance_reason: "나폴리탄의 핵심 소스로, 이 재료가 없으면 나폴리탄이 성립하지 않아요.",
      substitute_info: null,
    },
    {
      id: "i8",
      name: "굴소스",
      amount: "1T",
      suggested_amount: "약 1큰술",
      category: "seasoning",
      emoji: null,
      is_key_ingredient: false,
      importance: "substitutable",
      importance_reason: "감칠맛을 더해주는 소스예요. 볶음 조리에서 맛의 깊이를 더해요.",
      substitute_info: OYSTER_SAUCE_SUBSTITUTE_INFO,
    },
    {
      id: "i9",
      name: "버터",
      amount: "10~15g",
      suggested_amount: null,
      category: "seasoning",
      emoji: null,
      is_key_ingredient: false,
      importance: "optional",
      importance_reason: "마무리 단계에서 고소함과 풍미를 더해요.",
      substitute_info: {
        judgement: "optional",
        replacements: [],
        candidates: [],
        guidance: "생략해도 케첩과 굴소스 맛으로 맛있게 완성돼요.",
        taste_note: null,
        tool: null,
        can_omit: true,
        omit_note: "생략하면 고소한 풍미가 줄어들지만 나폴리탄의 맛은 유지돼요.",
        method_change_fallback: null,
      },
    },
    {
      id: "i10",
      name: "후추",
      amount: "약간",
      suggested_amount: null,
      category: "seasoning",
      emoji: null,
      is_key_ingredient: false,
      importance: "optional",
      importance_reason: "마무리에 향을 더해주는 양념이에요.",
      substitute_info: {
        judgement: "optional",
        replacements: [],
        candidates: [],
        guidance: "생략해도 맛에 큰 영향이 없어요.",
        taste_note: null,
        tool: null,
        can_omit: true,
        omit_note: "생략해도 맛에 큰 영향이 없어요.",
        method_change_fallback: null,
      },
    },
    {
      id: "i11",
      name: "파마산 치즈",
      amount: "취향껏",
      suggested_amount: null,
      category: "other",
      emoji: null,
      is_key_ingredient: false,
      importance: "optional",
      importance_reason: "마무리 토핑으로, 없어도 충분히 맛있어요.",
      substitute_info: {
        judgement: "optional",
        replacements: [],
        candidates: [],
        guidance: "생략해도 맛있어요. 취향에 따라 뿌리는 토핑이에요.",
        taste_note: null,
        tool: null,
        can_omit: true,
        omit_note: "취향 토핑이므로 생략해도 나폴리탄 맛에 영향이 없어요.",
        method_change_fallback: null,
      },
    },
  ],
  steps: [
    "팬에 올리브오일을 두르고 어슷 썬 소시지와 편마늘을 노릇하게 볶아요.",
    "양파를 넣고 같이 볶아요.",
    "물 500ml와 스파게티면을 넣고 중불에서 저어가며 면을 익혀요.",
    "면이 익으면 케첩과 굴소스를 넣고 잘 볶아요.",
    "불을 끄고 버터를 넣어 잔열로 잘 섞어요.",
    "후추를 갈아 넣고 파마산 치즈를 취향껏 뿌려요.",
  ],
  cooking_steps_version: 2,
  source_tips: [
    "면을 따로 삶을 필요 없이 팬 하나로 조리해요.",
    "플레이팅 팬에 바로 요리하면 설거지를 줄일 수 있어요.",
  ],
  source: null,
  warnings: [],
};

// ─── 사전 등록 레시피 목록 ───────────────────────────────────────────────────

export const DEMO_RECIPES: DemoRecipeData[] = [
  {
    hashes: [
      "3fa9514d115cd0715d21cfd4167d2f877513d00b6c3ade21bcbe3523d0ecb165", // 원팬 나폴리탄.png (원본)
    ],
    imagePath: "/demo/napolitana.png",
    extraction: NAPOLITANA_EXTRACTION,
  },
];

// ─── 공개 API ────────────────────────────────────────────────────────────────

/** 업로드된 파일의 SHA-256 해시로 사전 등록 레시피를 조회합니다. */
export function findDemoRecipeByHash(hash: string): DemoRecipeData | null {
  for (const recipe of DEMO_RECIPES) {
    if (recipe.hashes.includes(hash)) return recipe;
  }
  return null;
}

// ─── 정적 맞춤 레시피 생성 ───────────────────────────────────────────────────

/**
 * 사전 등록 레시피에 대해 Gemini API 없이 맞춤 레시피를 계산합니다.
 *
 * 반환값:
 *   - VerdictResult: 계산 성공
 *   - null: 필수 재료가 없거나 처리 불가 조합
 */
export function computeStaticVerdict(
  demo: DemoRecipeData,
  excludedIds: string[],
  replacementStatus: Record<string, ReplacementStatus>,
  baseIngredients: Ingredient[],
): VerdictResult | null {
  const extraction = demo.extraction;
  const idSet = new Set(excludedIds);
  if (idSet.size === 0) return null;

  // 필수 재료가 없으면 맞춤 처리 불가
  const essential = baseIngredients.filter(
    (i) => idSet.has(i.id) && i.importance === "essential"
  );
  if (essential.length > 0) return null;

  // 각 재료에 대한 판정 계산
  const changes: IngredientChange[] = [];
  // 대체재로 추가될 재료 목록: id → {name, amount}[]
  const substitutesAdded: { name: string; amount: string | null }[] = [];

  for (const id of excludedIds) {
    const ing = baseIngredients.find((i) => i.id === id);
    if (!ing) continue;
    const si = ing.substitute_info;

    if (!si || si.judgement === "optional" || ing.importance === "optional") {
      changes.push({
        ingredient_id: id,
        judgement: "optional",
        replacements: [],
        reason: "생략해도 완성에 영향이 없어요.",
        difference: null,
        cookingTip: null,
      });
      continue;
    }

    if (si.judgement === "substitute" && si.candidates && si.candidates.length > 0) {
      const candidate = si.candidates[0];
      const reps = candidate.replacements;
      substitutesAdded.push(...reps);
      changes.push({
        ingredient_id: id,
        judgement: "substitute",
        replacements: reps,
        reason: `${reps.map((r) => r.name).join("·")}(으)로 대체해요.`,
        difference: null,
        cookingTip: candidate.guidance ?? null,
      });
      continue;
    }

    // 처리 불가 케이스 (uncertain, method_change 등)
    changes.push({
      ingredient_id: id,
      judgement: "uncertain",
      replacements: [],
      reason: "대체 방법을 확인해 주세요.",
      difference: null,
      cookingTip: null,
    });
  }

  // 단계별 수정 계산 (나폴리탄 전용)
  const finalSteps = _computeNapolitanaSteps(extraction.steps, excludedIds, changes, baseIngredients);

  // 최종 재료 목록 구성
  const excludedSet = new Set(excludedIds);
  const substitutedNames = new Set(
    changes
      .filter((c) => c.judgement === "substitute")
      .flatMap((c) => c.replacements.map((r) => r.name))
  );
  const finalIngredients: FinalIngredient[] = [
    // 원본 재료에서 제외 재료 삭제, 대체재는 같은 위치에 삽입
    ...baseIngredients.flatMap((ing): FinalIngredient[] => {
      if (!excludedSet.has(ing.id)) {
        return [{ name: ing.name, amount: ing.amount, suggested_amount: ing.suggested_amount ?? null, category: ing.category, emoji: ing.emoji ?? null, is_key_ingredient: ing.is_key_ingredient }];
      }
      const change = changes.find((c) => c.ingredient_id === ing.id);
      if (change?.judgement === "substitute") {
        return change.replacements.map((r): FinalIngredient => ({
          name: r.name, amount: r.amount, suggested_amount: null, category: ing.category, emoji: null, is_key_ingredient: false,
        }));
      }
      return [];
    }),
  ].filter((ing) => {
    // merged_base_ids 처리: 대체재가 기존 재료와 같은 이름이면 중복 제거
    return true; // 나폴리탄 대체재는 원본 재료와 겹치지 않음
  });

  // 대체재로 추가한 재료 중 이미 finalIngredients에 포함된 것 제거 (중복 방지)
  const finalNames = new Set(finalIngredients.map((i) => i.name));
  const extraIngredients = substitutesAdded.filter(
    (s) => !finalNames.has(s.name) && !substitutedNames.has(s.name)
  );
  // extraIngredients는 flatMap 단계에서 이미 처리됨; 여기서는 tips/warnings 계산에만 사용

  // tips: 적용된 대체재에 따라 관련 팁 조정
  const omittedNames = new Set(
    changes.filter((c) => c.judgement === "optional").map((c) => {
      const ing = baseIngredients.find((i) => i.id === c.ingredient_id);
      return ing?.name ?? "";
    })
  );
  const filteredTips = extraction.source_tips.filter(
    (tip) => !omittedNames.has("버터") || !tip.includes("버터")
  );

  return {
    changes,
    final_ingredients: finalIngredients,
    final_steps: finalSteps,
    tips: filteredTips,
    warnings: [],
  };
}

/** 나폴리탄 레시피 조리 단계 수정 (정적 계산) */
function _computeNapolitanaSteps(
  originalSteps: string[],
  excludedIds: string[],
  changes: IngredientChange[],
  baseIngredients: Ingredient[],
): string[] {
  const idSet = new Set(excludedIds);
  const changeMap = new Map(changes.map((c) => [c.ingredient_id, c]));

  const isExcluded = (id: string) => idSet.has(id);
  const getSubstitute = (id: string): string | null => {
    const c = changeMap.get(id);
    if (c?.judgement === "substitute" && c.replacements.length > 0) {
      return c.replacements[0].name;
    }
    return null;
  };

  // 소시지(i2), 편마늘(i3), 올리브오일(i5) → step 0
  const step0Changed = isExcluded("i2") || isExcluded("i3") || isExcluded("i5");
  const sausage = isExcluded("i2") ? (getSubstitute("i2") ?? "소시지") : "소시지";
  const garlic = !isExcluded("i3");
  const oil = isExcluded("i5") ? (getSubstitute("i5") ?? "식용유") : "올리브오일";

  // 양파(i4) → step 1 (생략 시 단계 삭제)
  const step1Text = isExcluded("i4") ? "" : originalSteps[1];

  // 굴소스(i8) → step 3
  let step3Status: "original" | "substitute" | "omit" = "original";
  if (isExcluded("i8")) {
    const c = changeMap.get("i8");
    step3Status = c?.judgement === "substitute" ? "substitute" : "omit";
  }

  // 버터(i9) → step 4 (생략 시 단계 삭제)
  const step4Text = isExcluded("i9") ? "" : originalSteps[4];

  // 후추(i10), 파마산 치즈(i11) → step 5
  const step5Text = buildNapolitanaStep5({
    pepper: !isExcluded("i10"),
    parmesan: !isExcluded("i11"),
  });

  const rebuilt = [
    step0Changed ? buildNapolitanaStep0({ sausage, garlic, oil }) : originalSteps[0],
    step1Text,
    originalSteps[2],
    buildNapolitanaStep3(step3Status),
    step4Text,
    step5Text,
  ];

  return rebuilt.filter((s) => s !== "");
}

// ─── 샘플 체험용 ─────────────────────────────────────────────────────────────

/** 홈 화면 "샘플 레시피로 체험하기"에서 직접 사용하는 나폴리탄 추출 데이터 */
export const SAMPLE_RECIPE_NAPOLITANA = NAPOLITANA_EXTRACTION;
export const SAMPLE_RECIPE_ID = "one_pan_napolitan" as const;
