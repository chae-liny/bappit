// 밥핏 대체재료 DB
// 출처: bappit_substitution_review_v1.json (2026-12-14, review_version: 2.0-audit)
// 정책: 실조리 검증 전 파일럿 데이터. AI 추출 프롬프트에 주입하여 DB 우선 조회 후 맥락 판단.

export type SubstitutionStatus = "active" | "conditional" | "hold";

export interface SubstitutionSubstitute {
  ingredients: string[];
  startingAmount: string | null; // null = 환산량 미검증, AI가 비율 임의 생성 금지
}

export interface SubstitutionEntry {
  id: string;
  ingredient: string;
  status: SubstitutionStatus;
  substitute: SubstitutionSubstitute | null; // hold 항목은 null
  condition: string | null; // 적용 조건 (null = 조건 없음)
}

export const SUBSTITUTION_DB: SubstitutionEntry[] = [
  // ============================================================
  // 활성 항목 — retain_for_pilot (24개)
  // ============================================================
  {
    id: "oyster_sauce", ingredient: "굴소스", status: "active",
    substitute: { ingredients: ["진간장", "멸치액젓", "설탕"], startingAmount: "진간장 1/2큰술 + 멸치액젓 1/4작은술 + 설탕 1/2작은술" },
    condition: "볶음·조림 요리에만 적용. 굴소스 풍미가 주가 되는 소스 요리이면 적용 금지",
  },
  {
    id: "tuna_extract", ingredient: "참치액", status: "active",
    substitute: { ingredients: ["국간장"], startingAmount: "국간장 1/2큰술부터" },
    condition: "국·찌개 간 맞추기에만 적용. 어류 감칠맛은 완전히 대체 불가",
  },
  {
    id: "fish_sauce", ingredient: "피시소스", status: "active",
    substitute: { ingredients: ["멸치액젓"], startingAmount: "멸치액젓 1/2큰술부터" },
    condition: null,
  },
  {
    id: "gochujang_sauce", ingredient: "쌈장", status: "active",
    substitute: { ingredients: ["된장", "고추장", "설탕"], startingAmount: "된장 2작은술 + 고추장 1작은술 + 설탕 한 꼬집" },
    condition: null,
  },
  {
    id: "chili_oil", ingredient: "고추기름", status: "active",
    substitute: { ingredients: ["식용유", "고춧가루"], startingAmount: "식용유 1큰술 약불로 가열 후 불 끄고 고춧가루 1/2작은술 섞기" },
    condition: null,
  },
  {
    id: "chogochujang", ingredient: "초고추장", status: "active",
    substitute: { ingredients: ["고추장", "식초", "설탕"], startingAmount: "고추장 2작은술 + 식초 1작은술 + 설탕 1/2작은술" },
    condition: null,
  },
  {
    id: "lemon_juice", ingredient: "레몬즙", status: "active",
    substitute: { ingredients: ["식초"], startingAmount: "식초 1/2큰술부터" },
    condition: "레몬 향은 대체 불가. 산미 보완 용도에만 적용",
  },
  {
    id: "plum_syrup", ingredient: "매실청", status: "active",
    substitute: { ingredients: ["설탕", "식초"], startingAmount: "설탕 2작은술 + 식초 1/4작은술" },
    condition: "양념·볶음 단맛+산미 보완에만. 보존식·발효식 제외",
  },
  {
    id: "oligosaccharide", ingredient: "올리고당", status: "active",
    substitute: { ingredients: ["설탕"], startingAmount: "설탕 2작은술부터" },
    condition: "단맛 보완에만. 저당·다이어트 목적이면 적용 금지. 윤기·점도 중요 요리 제외",
  },
  {
    id: "corn_syrup", ingredient: "물엿", status: "active",
    substitute: { ingredients: ["설탕"], startingAmount: "설탕 2작은술부터" },
    condition: "단맛 보완에만. 강정·코팅 등 윤기·점도 중요 요리 제외",
  },
  {
    id: "honey", ingredient: "꿀", status: "active",
    substitute: { ingredients: ["설탕", "물"], startingAmount: "설탕 2작은술 + 물 1작은술" },
    condition: "단순 단맛·액상 보완에만. 꿀 고유 향·베이킹 기능 대체 불가",
  },
  {
    id: "brown_sugar", ingredient: "흑설탕", status: "active",
    substitute: { ingredients: ["백설탕"], startingAmount: "백설탕 1큰술" },
    condition: "단맛 중심 양념에만. 캐러멜 향·제과 기능 대체 불가",
  },
  {
    id: "butter", ingredient: "버터", status: "active",
    substitute: { ingredients: ["식용유"], startingAmount: "식용유 약 8g (버터 10g 기준)" },
    condition: "볶기·굽기용 기름 역할에만. 버터 풍미 중심 요리, 쿠키·케이크·마들렌 등 베이킹·제과 제외",
  },
  {
    id: "olive_oil", ingredient: "올리브오일", status: "active",
    substitute: { ingredients: ["식용유"], startingAmount: "식용유 1큰술" },
    condition: "가열 볶음·굽기에만. 올리브 향이 핵심인 드레싱·생채·생파스타 소스 제외",
  },
  {
    id: "grapeseed", ingredient: "포도씨유", status: "active",
    substitute: { ingredients: ["식용유"], startingAmount: "식용유 1큰술" },
    condition: "가열용에만",
  },
  {
    id: "peperoncino", ingredient: "페페론치노", status: "active",
    substitute: { ingredients: ["청양고추"], startingAmount: "청양고추 1/3개" },
    condition: null,
  },
  {
    id: "garlic_powder", ingredient: "마늘가루", status: "active",
    substitute: { ingredients: ["다진 마늘"], startingAmount: "다진 마늘 1/2작은술" },
    condition: "가열 요리 양념에만. 건식 시즈닝·드라이 rub 제외",
  },
  {
    id: "scallion", ingredient: "쪽파", status: "active",
    substitute: { ingredients: ["대파"], startingAmount: "대파 10g 가늘게 썰기" },
    condition: "소량 고명·무침·볶음에만. 쪽파가 핵심인 파김치 등 제외",
  },
  {
    id: "shallot", ingredient: "샬롯", status: "active",
    substitute: { ingredients: ["양파"], startingAmount: "양파 30g" },
    condition: "가열 요리에만. 샬롯이 핵심 풍미인 소스 제외",
  },
  {
    id: "bread_crumbs", ingredient: "빵가루", status: "active",
    substitute: { ingredients: ["식빵"], startingAmount: "식빵을 잘게 부숴 약불에서 수분 날린 뒤 사용" },
    condition: "식빵 보유 필수 확인",
  },
  {
    id: "avocado_oil", ingredient: "아보카도오일", status: "active",
    substitute: { ingredients: ["식용유"], startingAmount: "식용유 1큰술" },
    condition: "가열용에만",
  },
  {
    id: "pancake_mix", ingredient: "부침가루", status: "active",
    substitute: { ingredients: ["밀가루", "소금"], startingAmount: "밀가루 1컵 + 소금 1/4작은술" },
    condition: "전·부침개 기본 반죽에만. 튀김옷 제외",
  },
  {
    id: "soup_soy", ingredient: "국간장", status: "active",
    substitute: { ingredients: ["진간장", "소금"], startingAmount: "진간장 1작은술 + 소금 한 꼬집부터" },
    condition: "국물 간 맞추기에만. 진간장 색·향 차이 있음",
  },
  {
    id: "herb_salt", ingredient: "허브솔트", status: "active",
    substitute: { ingredients: ["소금", "후추"], startingAmount: "소금 1/2작은술 + 후추 한 꼬집" },
    condition: null,
  },

  // ============================================================
  // 조건부 항목 — revise_or_restrict (18개)
  // ============================================================
  {
    id: "chicken_stock", ingredient: "치킨스톡", status: "conditional",
    substitute: { ingredients: ["소금"], startingAmount: "소금 한 꼬집부터" },
    condition: "간 보완에만. 육수·국물 맛이 주가 되는 요리(탕·스프 등)이면 적용 금지",
  },
  {
    id: "tsuyu", ingredient: "쯔유", status: "conditional",
    substitute: { ingredients: ["진간장", "설탕", "물"], startingAmount: "진간장 1/2큰술 + 설탕 1/2작은술 + 물 1/2큰술" },
    condition: "덮밥·볶음 소량 양념에만. 가쓰오 풍미 대체 불가. 쯔유가 주 소스인 요리 제외",
  },
  {
    id: "doubanjiang", ingredient: "두반장", status: "conditional",
    substitute: { ingredients: ["된장", "고추장"], startingAmount: null },
    condition: "환산량 미검증, 기존 양념과 중복 여부 반드시 확인. 비율 임의 생성 금지",
  },
  {
    id: "sriracha", ingredient: "스리라차", status: "conditional",
    substitute: { ingredients: ["고추장", "식초", "물"], startingAmount: "고추장 2작은술 + 식초 1/2작은술 + 물 1/2작은술" },
    condition: "소량 혼합 양념에만. 저당·글루텐프리 목적이면 고추장 사용 전 확인 필수",
  },
  {
    id: "tonkatsu_sauce", ingredient: "돈가스소스", status: "conditional",
    substitute: { ingredients: ["케첩", "진간장", "설탕"], startingAmount: "케첩 2작은술 + 진간장 1/2작은술 + 설탕 한 꼬집" },
    condition: "단짠맛 보완 용도만. 돈가스소스가 주 소스인 경우 풍미 차이 큼. 직접 검증 미완료",
  },
  {
    id: "balsamic", ingredient: "발사믹 식초", status: "conditional",
    substitute: { ingredients: ["식초", "설탕"], startingAmount: "식초 1/2큰술 + 설탕 1/2작은술" },
    condition: "드레싱 산미 보완에만. 발사믹 향 대체 불가. 비율 미검증",
  },
  {
    id: "lime_juice", ingredient: "라임즙", status: "conditional",
    substitute: { ingredients: ["식초"], startingAmount: "식초 1/2큰술부터" },
    condition: "라임 향이 핵심인 요리 제외. 산미 보완에만",
  },
  {
    id: "allulose", ingredient: "알룰로스", status: "conditional",
    substitute: { ingredients: ["설탕"], startingAmount: "설탕 1/2큰술부터" },
    condition: "저당·다이어트·건강 목적 레시피면 적용 금지. 일반 단맛 보완에만",
  },
  {
    id: "cream", ingredient: "생크림", status: "conditional",
    substitute: { ingredients: ["우유"], startingAmount: "우유 100ml (약불에서 천천히 졸이기)" },
    condition: "소스류(파스타·조림 소스)에만. 휘핑·케이크·베이킹 제외",
  },
  {
    id: "starch", ingredient: "전분가루", status: "conditional",
    substitute: { ingredients: ["밀가루"], startingAmount: "밀가루 1큰술" },
    condition: "겉옷(튀김옷·전분 코팅)에만. 전분물(소스 걸쭉하게)·바삭함 중요·글루텐프리 제외",
  },
  {
    id: "frying_mix", ingredient: "튀김가루", status: "conditional",
    substitute: { ingredients: ["밀가루", "물"], startingAmount: "밀가루 1컵 + 차가운 물 적당량" },
    condition: "간단한 튀김옷에만. 물 양은 원 레시피 기준. 바삭함 차이 있음",
  },
  {
    id: "red_chili_flakes", ingredient: "크러쉬드 레드페퍼", status: "conditional",
    substitute: { ingredients: ["고춧가루"], startingAmount: "고춧가루 1/2작은술부터" },
    condition: "가열 양념 소량에만. 입자·향 차이 있음",
  },
  {
    id: "onion_powder", ingredient: "양파가루", status: "conditional",
    substitute: { ingredients: ["양파"], startingAmount: "양파 1큰술 곱게 다져 볶기" },
    condition: "가열 후 수분 충분히 날리는 요리에만. 건식 시즈닝 제외",
  },
  {
    id: "sesame_oil_alt", ingredient: "들기름", status: "conditional",
    substitute: { ingredients: ["참기름"], startingAmount: "참기름 1/2큰술부터" },
    condition: "나물·덮밥 마무리 소량에만. 들기름이 핵심 풍미인 요리(들기름 막국수 등) 제외",
  },
  {
    id: "cooking_wine", ingredient: "맛술", status: "conditional",
    substitute: { ingredients: ["소주", "설탕"], startingAmount: "소주 1/2큰술 + 설탕 1/2작은술 (가열 초반에)" },
    condition: "알코올 제한 없는 경우에만. 소주 보유 여부 확인 필수",
  },
  {
    id: "mirin", ingredient: "미림", status: "conditional",
    substitute: { ingredients: ["소주", "설탕"], startingAmount: "소주 1/2큰술 + 설탕 1/2작은술 (가열 초반에)" },
    condition: "알코올 제한 없는 경우에만. 소주 보유 여부 확인 필수",
  },
  {
    id: "salted_shrimp", ingredient: "새우젓", status: "conditional",
    substitute: { ingredients: ["소금"], startingAmount: "소금 한 꼬집부터" },
    condition: "염도 보완에만. 김치·새우젓 풍미 핵심 요리 제외",
  },
  {
    id: "anchovy_sauce", ingredient: "멸치액젓", status: "conditional",
    substitute: { ingredients: ["국간장"], startingAmount: "국간장 1/2큰술부터" },
    condition: "국·찌개 소량 간 맞추기에만. 김치·젓갈 중심 요리 제외",
  },

  // ============================================================
  // 추천 보류 — hold (8개)
  // ============================================================
  { id: "hot_sauce",      ingredient: "핫소스",        status: "hold", substitute: null, condition: null },
  { id: "maple",          ingredient: "메이플시럽",     status: "hold", substitute: null, condition: null },
  { id: "greek_yogurt",   ingredient: "그릭요거트",     status: "hold", substitute: null, condition: null },
  { id: "parmesan",       ingredient: "파마산 치즈",    status: "hold", substitute: null, condition: null },
  { id: "canola_oil",     ingredient: "카놀라유",       status: "hold", substitute: null, condition: null },
  { id: "grana_padano",   ingredient: "그라나파다노",   status: "hold", substitute: null, condition: null },
  { id: "kelp_stock",     ingredient: "다시마육수",     status: "hold", substitute: null, condition: null },
  { id: "anchovy_stock",  ingredient: "멸치육수",       status: "hold", substitute: null, condition: null },
];

// 재료명으로 DB 항목 조회 (소프트 매칭)
export function findSubstitutionEntry(ingredientName: string): SubstitutionEntry | null {
  if (!ingredientName) return null;
  const norm = (s: string) => s.trim().replace(/\s+/g, "").toLowerCase();
  const target = norm(ingredientName);
  return (
    SUBSTITUTION_DB.find((e) => {
      const en = norm(e.ingredient);
      return target === en || target.includes(en) || en.includes(target);
    }) ?? null
  );
}

// AI 추출 프롬프트에 주입할 DB 텍스트 생성
export function buildSubstitutionDBPrompt(): string {
  const active      = SUBSTITUTION_DB.filter((e) => e.status === "active");
  const conditional = SUBSTITUTION_DB.filter((e) => e.status === "conditional");
  const hold        = SUBSTITUTION_DB.filter((e) => e.status === "hold");

  const fmtEntry = (e: SubstitutionEntry): string => {
    const subs = e.substitute!.ingredients.join(" + ");
    const amt  = e.substitute!.startingAmount
      ? `시작량(미검증): ${e.substitute!.startingAmount}`
      : "계량 미검증";
    const cond = e.condition ? `조건: ${e.condition}` : "";
    return `  ${e.ingredient} → ${subs} | ${[amt, cond].filter(Boolean).join(" | ")}`;
  };

  return `[대체재료 DB — substitute_info 생성 시 반드시 참고]
DB 등록 재료는 아래 규칙을 따르세요:
1. 활성·조건부 항목: DB 대체안만 사용, AI가 별도 대체재를 임의 생성하지 않음
2. 조건이 현재 레시피 맥락과 맞지 않으면: judgement="uncertain", replacements=[]
3. 추천 보류 항목: judgement="uncertain", replacements=[], guidance="적절한 대체 방법이 확인되지 않았어요."
4. DB 미등록 재료: 기존 판단 기준 적용 (AI 자체 판단 허용)
5. DB 항목의 candidates: DB 대체안 1개만 작성 (복수 candidates 생성 금지)
6. 계량 미검증 항목: guidance에 "시작량으로만 참고하고 간을 보면서 조절해요" 반드시 포함
7. 전체 DB 항목: 대체재료 보유 여부는 사용자 확인 단계에서 처리하므로 availability_check 고려 불필요

■ 활성 항목 (레시피 맥락이 맞으면 적용):
${active.map(fmtEntry).join("\n")}

■ 조건부 항목 (조건 반드시 확인 후 적용):
${conditional.map(fmtEntry).join("\n")}

■ 추천 보류 (대체 추천 금지, judgement="uncertain"):
${hold.map((e) => e.ingredient).join(", ")}`;
}
