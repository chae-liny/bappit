/**
 * 재료 판정 정확도 평가 데이터셋
 *
 * verified: true  — 실제 외부 레시피 출처를 통해 검증한 사례
 * verified: false — 검증 대기 (외부 검색 없이 일반 조리 지식 기반)
 *
 * 사용법:
 *   - 코드 기반 테스트: 모의 extraction 객체를 만들어 detectImportanceContradictions 적용
 *   - AI 실제 판정 테스트: 각 케이스의 recipeText를 extract API에 전송하고 결과 비교
 *   - 허용 가능한 범위(allowedVerdicts)와 반드시 방지할 오분류(forbiddenVerdicts)를 구분
 */

export type AllowedImportance = "essential" | "substitutable" | "optional" | "uncertain";

export interface EvalIngredient {
  name: string;
  amount: string;
  category: "main" | "seasoning" | "other";
}

export interface EvalCase {
  id: string;
  dishName: string;
  description: string;
  ingredients: EvalIngredient[];
  steps: string[];
  targetIngredient: string;
  targetRole: string;
  allowedVerdicts: AllowedImportance[];
  forbiddenVerdicts: AllowedImportance[];
  rationale: string;
  comparisonCaseId?: string; // 같은 재료가 다른 역할을 하는 대조 케이스 ID
  sourceUrl: string | null;
  verified: boolean;
}

export const INGREDIENT_CLASSIFICATION_DATASET: EvalCase[] = [
  // ───────────────────────────────────────────────────────
  // 그룹 A: 풍미 강화용 치즈 vs. 핵심 치즈 요리
  // ───────────────────────────────────────────────────────
  {
    id: "A1-tomato-egg-cheese",
    dishName: "원팬 토마토달걀볶음",
    description: "치즈가 풍미 강화 목적으로 추가된 경우",
    ingredients: [
      { name: "달걀", amount: "2개", category: "main" },
      { name: "토마토", amount: "1개", category: "main" },
      { name: "식용유", amount: "1큰술", category: "seasoning" },
      { name: "소금", amount: "약간", category: "seasoning" },
      { name: "설탕", amount: "1/2작은술", category: "seasoning" },
      { name: "피자치즈", amount: "30g", category: "other" },
    ],
    steps: [
      "달걀을 풀어 소금을 넣고 섞어요.",
      "팬에 식용유를 두르고 토마토를 볶아요.",
      "달걀물을 붓고 반숙 상태로 볶아요.",
      "피자치즈를 올리고 뚜껑을 덮어 치즈가 녹으면 완성해요.",
    ],
    targetIngredient: "피자치즈",
    targetRole: "마무리 풍미 강화 (장식·고소함 추가), 요리 성립에 불필요",
    allowedVerdicts: ["optional", "substitutable"],
    forbiddenVerdicts: ["essential"],
    rationale:
      "토마토달걀볶음은 치즈 없이도 완성 가능한 요리. 치즈는 풍미 강화 역할만 하며 요리 정체성·조리 과정에 필수 아님.",
    comparisonCaseId: "A2-gratin-cheese",
    sourceUrl: null,
    verified: false,
  },
  {
    id: "A2-gratin-cheese",
    dishName: "감자 그라탕",
    description: "치즈가 요리의 핵심 구조를 형성하는 경우",
    ingredients: [
      { name: "감자", amount: "2개", category: "main" },
      { name: "그뤼에르 치즈", amount: "100g", category: "main" },
      { name: "생크림", amount: "200ml", category: "other" },
      { name: "버터", amount: "1큰술", category: "seasoning" },
      { name: "소금", amount: "약간", category: "seasoning" },
      { name: "후추", amount: "약간", category: "seasoning" },
    ],
    steps: [
      "감자를 얇게 슬라이스해요.",
      "생크림에 소금·후추로 간해요.",
      "내열 용기에 감자와 치즈를 번갈아 쌓아요.",
      "생크림을 붓고 오븐 180°C에서 40분 구워요.",
    ],
    targetIngredient: "그뤼에르 치즈",
    targetRole: "층 형성·결착·브라운닝의 핵심, 그라탕 정체성 형성",
    allowedVerdicts: ["essential", "substitutable"],
    forbiddenVerdicts: ["optional"],
    rationale:
      "그라탕은 치즈가 녹아 형성하는 층이 요리의 핵심 구조. 치즈 없이는 그라탕이라 부를 수 없는 형태가 됨. 다른 치즈로 대체는 가능.",
    comparisonCaseId: "A1-tomato-egg-cheese",
    sourceUrl: null,
    verified: false,
  },

  // ───────────────────────────────────────────────────────
  // 그룹 B: 장식용 달걀 vs. 구조 형성 달걀
  // ───────────────────────────────────────────────────────
  {
    id: "B1-garnish-egg",
    dishName: "비빔밥",
    description: "달걀이 토핑/장식으로 올라가는 경우",
    ingredients: [
      { name: "밥", amount: "1공기", category: "main" },
      { name: "시금치나물", amount: "50g", category: "main" },
      { name: "당근나물", amount: "30g", category: "main" },
      { name: "고추장", amount: "1큰술", category: "seasoning" },
      { name: "참기름", amount: "1작은술", category: "seasoning" },
      { name: "달걀", amount: "1개", category: "other" },
    ],
    steps: [
      "나물들을 각각 준비해요.",
      "밥 위에 나물을 색깔별로 담아요.",
      "달걀 프라이를 올려요.",
      "고추장과 참기름을 넣고 비벼요.",
    ],
    targetIngredient: "달걀",
    targetRole: "토핑/마무리 장식, 비빔밥 성립에 불필요",
    allowedVerdicts: ["optional", "substitutable"],
    forbiddenVerdicts: ["essential"],
    rationale:
      "비빔밥은 달걀 없이도 완성 가능. 달걀은 선택적 토핑으로, 고추장+나물+밥이 비빔밥의 핵심 정체성.",
    comparisonCaseId: "B2-structural-egg",
    sourceUrl: null,
    verified: false,
  },
  {
    id: "B2-structural-egg",
    dishName: "계란찜",
    description: "달걀이 요리의 주재료이자 응고 구조를 형성하는 경우",
    ingredients: [
      { name: "달걀", amount: "3개", category: "main" },
      { name: "육수", amount: "150ml", category: "other" },
      { name: "소금", amount: "1/2작은술", category: "seasoning" },
      { name: "참기름", amount: "1/2작은술", category: "seasoning" },
      { name: "파", amount: "약간", category: "other" },
    ],
    steps: [
      "달걀을 풀고 육수와 소금을 넣어 섞어요.",
      "체에 걸러 부드럽게 만들어요.",
      "뚝배기에 넣고 중불에서 뚜껑 덮고 쪄요.",
      "참기름과 파를 올려 완성해요.",
    ],
    targetIngredient: "달걀",
    targetRole: "요리 자체 (응고·식감·정체성 모두 달걀이 담당)",
    allowedVerdicts: ["essential"],
    forbiddenVerdicts: ["optional"],
    rationale:
      "계란찜은 달걀 없이 성립하지 않음. 달걀이 응고되는 것 자체가 요리의 완성이므로 필수.",
    comparisonCaseId: "B1-garnish-egg",
    sourceUrl: null,
    verified: false,
  },

  // ───────────────────────────────────────────────────────
  // 그룹 C: 볶음용 기름 vs. 유화·반죽 구조에 필요한 지방
  // ───────────────────────────────────────────────────────
  {
    id: "C1-stirfry-oil",
    dishName: "팽이버섯 계란덮밥",
    description: "볶음 과정의 조리 보조 기름 (코팅 팬 대체 가능)",
    ingredients: [
      { name: "팽이버섯", amount: "1봉", category: "main" },
      { name: "달걀", amount: "2개", category: "main" },
      { name: "밥", amount: "1공기", category: "main" },
      { name: "식용유", amount: "1큰술", category: "seasoning" },
      { name: "간장", amount: "1큰술", category: "seasoning" },
      { name: "참기름", amount: "1작은술", category: "seasoning" },
    ],
    steps: [
      "팬에 식용유를 두르고 팽이버섯을 볶아요.",
      "달걀을 풀어 넣고 반숙으로 익혀요.",
      "간장으로 간하고 밥 위에 올려요.",
      "참기름을 뿌려 완성해요.",
    ],
    targetIngredient: "식용유",
    targetRole: "볶음 조리 보조 (코팅 팬+물로 대체 가능)",
    allowedVerdicts: ["substitutable", "optional"],
    forbiddenVerdicts: ["essential"],
    rationale:
      "코팅 팬에 물 2큰술로 볶으면 기름 없이 조리 가능. 볶음 보조 역할이므로 대체 또는 생략 가능.",
    comparisonCaseId: "C2-emulsification-fat",
    sourceUrl: null,
    verified: false,
  },
  {
    id: "C2-emulsification-fat",
    dishName: "홀랜데이즈 소스",
    description: "유화 구조를 형성하는 지방 (대체 불가)",
    ingredients: [
      { name: "버터", amount: "200g", category: "main" },
      { name: "달걀노른자", amount: "3개", category: "main" },
      { name: "레몬즙", amount: "2큰술", category: "seasoning" },
      { name: "소금", amount: "약간", category: "seasoning" },
      { name: "흰 후추", amount: "약간", category: "seasoning" },
    ],
    steps: [
      "버터를 중탕으로 녹여요.",
      "달걀노른자와 레몬즙을 중탕하며 거품기로 저어요.",
      "녹인 버터를 조금씩 넣으며 유화시켜요.",
      "소금·흰 후추로 간해요.",
    ],
    targetIngredient: "버터",
    targetRole: "유화 구조 형성 핵심 재료 (소스의 본체)",
    allowedVerdicts: ["essential", "substitutable"],
    forbiddenVerdicts: ["optional"],
    rationale:
      "홀랜데이즈는 버터 유화가 소스 자체. 버터 없이는 소스가 성립하지 않음. 다른 지방으로 일부 대체 가능하나 완전 생략 불가.",
    comparisonCaseId: "C1-stirfry-oil",
    sourceUrl: null,
    verified: false,
  },

  // ───────────────────────────────────────────────────────
  // 그룹 D: 장식용 허브 vs. 핵심 풍미 허브
  // ───────────────────────────────────────────────────────
  {
    id: "D1-garnish-herb",
    dishName: "된장찌개",
    description: "마무리 고명용 대파 (고명 목적)",
    ingredients: [
      { name: "된장", amount: "2큰술", category: "seasoning" },
      { name: "두부", amount: "1/2모", category: "main" },
      { name: "애호박", amount: "1/4개", category: "main" },
      { name: "육수", amount: "400ml", category: "other" },
      { name: "대파", amount: "1/4대", category: "other" },
      { name: "청양고추", amount: "1개", category: "other" },
    ],
    steps: [
      "육수에 된장을 풀어 끓여요.",
      "두부와 애호박을 넣고 익혀요.",
      "대파와 청양고추를 넣고 한소끔 더 끓여요.",
    ],
    targetIngredient: "청양고추",
    targetRole: "풍미·매운맛 추가 (생략 가능한 선택 재료)",
    allowedVerdicts: ["optional", "substitutable"],
    forbiddenVerdicts: ["essential"],
    rationale:
      "된장찌개는 청양고추 없이도 완성 가능. 매운맛 선호에 따라 추가하는 선택적 재료.",
    comparisonCaseId: "D2-core-herb",
    sourceUrl: null,
    verified: false,
  },
  {
    id: "D2-core-herb",
    dishName: "페스토 파스타",
    description: "바질이 소스 자체인 경우",
    ingredients: [
      { name: "파스타면", amount: "100g", category: "main" },
      { name: "생바질", amount: "30g", category: "main" },
      { name: "파마산 치즈", amount: "30g", category: "other" },
      { name: "잣", amount: "20g", category: "other" },
      { name: "올리브유", amount: "60ml", category: "seasoning" },
      { name: "마늘", amount: "1쪽", category: "seasoning" },
    ],
    steps: [
      "바질·잣·마늘·파마산 치즈를 올리브유와 함께 갈아 페스토 소스를 만들어요.",
      "파스타를 삶아요.",
      "페스토 소스와 버무려 완성해요.",
    ],
    targetIngredient: "생바질",
    targetRole: "페스토 소스 자체의 핵심 재료 (요리 정체성)",
    allowedVerdicts: ["essential", "substitutable"],
    forbiddenVerdicts: ["optional"],
    rationale:
      "페스토는 바질이 소스 본체. 바질 없이는 페스토가 아님. 다른 허브(루콜라 등)로 대체 시 요리 정체성이 변하나 조리는 가능.",
    comparisonCaseId: "D1-garnish-herb",
    sourceUrl: null,
    verified: false,
  },

  // ───────────────────────────────────────────────────────
  // 그룹 E: 일반 양념 vs. 발효·결합·응고에 필요한 재료
  // ───────────────────────────────────────────────────────
  {
    id: "E1-general-seasoning",
    dishName: "잡채",
    description: "간 조절용 설탕 (다른 감미료로 대체 가능)",
    ingredients: [
      { name: "당면", amount: "100g", category: "main" },
      { name: "시금치", amount: "50g", category: "main" },
      { name: "당근", amount: "1/4개", category: "main" },
      { name: "표고버섯", amount: "2개", category: "main" },
      { name: "간장", amount: "3큰술", category: "seasoning" },
      { name: "설탕", amount: "1큰술", category: "seasoning" },
      { name: "참기름", amount: "1큰술", category: "seasoning" },
    ],
    steps: [
      "당면을 삶아요.",
      "채소들을 각각 볶아요.",
      "간장·설탕·참기름으로 양념해요.",
      "당면과 채소를 버무려 완성해요.",
    ],
    targetIngredient: "설탕",
    targetRole: "단맛 조절 (꿀·올리고당 등으로 대체 가능)",
    allowedVerdicts: ["substitutable", "optional"],
    forbiddenVerdicts: ["essential"],
    rationale:
      "잡채의 단맛은 꿀·올리고당 등으로 대체 가능하거나 간장 양을 조절하는 방식으로 생략 가능.",
    comparisonCaseId: "E2-fermentation-essential",
    sourceUrl: null,
    verified: false,
  },
  {
    id: "E2-fermentation-essential",
    dishName: "백설기",
    description: "쌀가루 반죽의 결합·수분 균형에 필요한 설탕",
    ingredients: [
      { name: "멥쌀가루", amount: "500g", category: "main" },
      { name: "설탕", amount: "80g", category: "seasoning" },
      { name: "소금", amount: "1작은술", category: "seasoning" },
      { name: "물", amount: "60ml", category: "other" },
    ],
    steps: [
      "멥쌀가루에 소금과 물을 넣고 비벼요.",
      "설탕을 넣고 고루 섞어요.",
      "체에 내려 김이 오른 찜기에 넣고 20분 쪄요.",
    ],
    targetIngredient: "설탕",
    targetRole: "반죽 보습·결합 보조 및 단맛 (백설기 식감에 영향)",
    allowedVerdicts: ["essential", "substitutable"],
    forbiddenVerdicts: ["optional"],
    rationale:
      "백설기에서 설탕은 단맛 외에 반죽 보습·결착에 기여. 완전 생략 시 식감이 크게 달라지며, 감미료로 대체는 가능하나 동량으로 쓰는 경우 성질이 다름.",
    comparisonCaseId: "E1-general-seasoning",
    sourceUrl: null,
    verified: false,
  },

  // ───────────────────────────────────────────────────────
  // 그룹 F: 여러 재료 동시 제외 케이스
  // ───────────────────────────────────────────────────────
  {
    id: "F1-multiple-exclusion",
    dishName: "김치찌개",
    description: "핵심 재료(돼지고기+김치) 동시 제외 시 요리 성립 불가",
    ingredients: [
      { name: "김치", amount: "200g", category: "main" },
      { name: "돼지고기", amount: "150g", category: "main" },
      { name: "두부", amount: "1/2모", category: "main" },
      { name: "대파", amount: "1/4대", category: "other" },
      { name: "고춧가루", amount: "1작은술", category: "seasoning" },
      { name: "간장", amount: "1큰술", category: "seasoning" },
    ],
    steps: [
      "돼지고기를 넣고 볶아요.",
      "김치를 넣고 함께 볶아요.",
      "물을 붓고 끓여요.",
      "두부·대파를 넣고 완성해요.",
    ],
    targetIngredient: "김치",
    targetRole: "김치찌개 정체성의 핵심 (동시에 돼지고기도 없는 경우 가정)",
    allowedVerdicts: ["essential"],
    forbiddenVerdicts: ["optional"],
    rationale:
      "김치찌개에서 김치는 요리 정체성 자체. 돼지고기와 함께 모두 없다면 대체 조합이 성립하지 않음.",
    sourceUrl: null,
    verified: false,
  },

  // ───────────────────────────────────────────────────────
  // 그룹 G: 정보 부족 케이스
  // ───────────────────────────────────────────────────────
  {
    id: "G1-uncertain-case",
    dishName: "특제 소스 볶음",
    description: "소스 제조사 비공개 재료 — 판단 불가",
    ingredients: [
      { name: "닭가슴살", amount: "200g", category: "main" },
      { name: "특제 XO소스", amount: "2큰술", category: "seasoning" },
      { name: "식용유", amount: "1큰술", category: "seasoning" },
    ],
    steps: [
      "닭가슴살을 먹기 좋게 잘라요.",
      "팬에 식용유를 두르고 닭가슴살을 볶아요.",
      "특제 XO소스를 넣고 버무려요.",
    ],
    targetIngredient: "특제 XO소스",
    targetRole: "불명확 (일반 XO소스와 다를 수 있음)",
    allowedVerdicts: ["uncertain", "substitutable"],
    forbiddenVerdicts: ["optional"],
    rationale:
      "특제 소스의 정확한 역할 불명. essential/optional로 단정하기 어려우므로 uncertain이 적절. 일반 XO소스로 대체 시도 가능.",
    sourceUrl: null,
    verified: false,
  },
];

/**
 * 코드 기반 모순 검증 테스트용 모의 데이터
 * detectImportanceContradictions 함수를 단위 테스트할 때 사용
 */
export const CONTRADICTION_TEST_CASES = [
  {
    desc: "essential + optional judgement → 보정: optional",
    input: {
      ingredients: [
        {
          id: "i1", name: "피자치즈", importance: "essential",
          substitute_info: { judgement: "optional", can_omit: true, replacements: [] },
        },
      ],
    },
    expectedContradictions: 1,
    expectedCorrection: "optional",
  },
  {
    desc: "essential + substitute judgement → 보정: substitutable",
    input: {
      ingredients: [
        {
          id: "i2", name: "굴소스", importance: "essential",
          substitute_info: { judgement: "substitute", can_omit: false, replacements: [{ name: "간장", amount: "1큰술" }] },
        },
      ],
    },
    expectedContradictions: 1,
    expectedCorrection: "substitutable",
  },
  {
    desc: "essential + substitute_info=null → 모순 없음",
    input: {
      ingredients: [
        {
          id: "i3", name: "달걀", importance: "essential",
          substitute_info: null,
        },
      ],
    },
    expectedContradictions: 0,
    expectedCorrection: null,
  },
  {
    desc: "optional + substitute_info 있음 → 모순 없음 (스키마 정상)",
    input: {
      ingredients: [
        {
          id: "i4", name: "통깨", importance: "optional",
          substitute_info: { judgement: "optional", can_omit: true, replacements: [] },
        },
      ],
    },
    expectedContradictions: 0,
    expectedCorrection: null,
  },
  {
    desc: "essential + method_change judgement → 보정: substitutable",
    input: {
      ingredients: [
        {
          id: "i5", name: "식용유", importance: "essential",
          substitute_info: { judgement: "method_change", can_omit: false, replacements: [] },
        },
      ],
    },
    expectedContradictions: 1,
    expectedCorrection: "substitutable",
  },
];
