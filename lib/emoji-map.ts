// 재료 이모지: 정확한 명칭 매핑
const INGREDIENT_EXACT: Record<string, string> = {
  // 달걀/계란 (별칭 통합)
  "계란": "🥚", "달걀": "🥚",
  "달걀노른자": "🥚", "계란노른자": "🥚",
  "달걀흰자": "🥚", "계란흰자": "🥚",
  "메추리알": "🥚",

  // 채소
  "토마토": "🍅", "방울토마토": "🍅",
  "감자": "🥔", "고구마": "🍠",
  "양파": "🧅",
  "대파": "🌿", "쪽파": "🌿", "파": "🌿",
  "마늘": "🧄",
  "당근": "🥕",
  "오이": "🥒", "애호박": "🥒",
  "브로콜리": "🥦",
  "시금치": "🥬", "상추": "🥬", "양상추": "🥬", "배추": "🥬",
  "콩나물": "🌱", "숙주나물": "🌱",
  "피망": "🫑", "파프리카": "🫑",
  "고추": "🌶️", "청양고추": "🌶️",

  // 버섯 (전체 명칭 포함)
  "버섯": "🍄",
  "팽이버섯": "🍄", "표고버섯": "🍄",
  "느타리버섯": "🍄", "새송이버섯": "🍄", "양송이버섯": "🍄",

  // 고기
  "닭고기": "🍗", "닭": "🍗",
  "닭다리": "🍗", "닭가슴살": "🍗", "닭날개": "🍗", "닭다리살": "🍗", "닭볶음용": "🍗",
  "소고기": "🥩", "쇠고기": "🥩", "안심": "🥩", "등심": "🥩",
  "돼지고기": "🥩", "목살": "🥩",
  "삼겹살": "🥓", "베이컨": "🥓",
  "소시지": "🌭",

  // 해산물
  "새우": "🍤",
  "오징어": "🦑", "꼴뚜기": "🦑",
  "조개": "🦪", "바지락": "🦪", "홍합": "🦪", "모시조개": "🦪",
  "연어": "🐟", "참치": "🐟", "고등어": "🐟", "명태": "🐟", "대구": "🐟",
  "문어": "🐙",
  "게": "🦀", "꽃게": "🦀",

  // 곡류/면
  "쌀": "🍚", "밥": "🍚",
  "식빵": "🍞", "빵": "🍞",
  "파스타": "🍝", "스파게티": "🍝",
  "면": "🍜", "국수": "🍜", "라면": "🍜", "당면": "🍜", "냉면": "🍜",

  // 유제품
  "우유": "🥛", "생크림": "🥛",
  "버터": "🧈",
  "치즈": "🧀", "피자치즈": "🧀",
  "모차렐라치즈": "🧀", "모차렐라": "🧀",
  "크림치즈": "🧀", "슬라이스치즈": "🧀",

  // 과일
  "아보카도": "🥑",
  "레몬": "🍋", "라임": "🍋",
  "사과": "🍎",
  "배": "🍐",
  "딸기": "🍓",
  "포도": "🍇",
  "수박": "🍉",
  "복숭아": "🍑",
  "바나나": "🍌",
  "오렌지": "🍊",
  "파인애플": "🍍",
  "망고": "🥭",
  "블루베리": "🫐",
  "체리": "🍒",

  // 한국 식재료
  "김치": "🥬",
  "두부": "🥣",   // 적절한 이모지 없음 → fallback
  "떡": "🍢",
};

// 접미사 기반 매핑 (정확한 일치 없을 때 적용, 보수적 적용)
const SUFFIX_MAP: Array<{ suffix: string; emoji: string }> = [
  { suffix: "버섯", emoji: "🍄" },
  { suffix: "치즈", emoji: "🧀" },
  { suffix: "고기", emoji: "🥩" },   // 양고기, 오리고기 등
  { suffix: "살", emoji: "🥩" },      // 갈비살, 등심살 등
];

// 재료 이모지 조회 (코드 매핑 → AI 이모지 → fallback)
export function getIngredientEmoji(name: string, aiEmoji?: string | null): string {
  const n = name.trim();

  // 1. 정확한 매핑
  const exact = INGREDIENT_EXACT[n];
  if (exact) return exact;

  // 2. 접미사 매핑 (최소 2글자 이상일 때)
  for (const { suffix, emoji } of SUFFIX_MAP) {
    if (n.length > suffix.length && n.endsWith(suffix)) return emoji;
  }

  // 3. AI가 선정한 이모지 유지 (매핑 없는 재료)
  if (aiEmoji) return aiEmoji;

  // 4. Fallback
  return "🥣";
}

// 요리 유형 → 이모지 (구체적인 패턴을 먼저 체크)
const DISH_PATTERNS: Array<{ keywords: string[]; emoji: string }> = [
  { keywords: ["파스타", "스파게티", "리조또", "뇨끼"], emoji: "🍝" },
  { keywords: ["볶음밥", "볶음면"], emoji: "🍚" }, // 볶음 보다 먼저 체크
  { keywords: ["덮밥", "비빔밥", "오므라이스"], emoji: "🍚" },
  { keywords: ["라면", "우동", "소바", "냉면", "쌀국수", "짜장면", "짬뽕"], emoji: "🍜" },
  { keywords: ["국수", "면요리"], emoji: "🍜" },
  { keywords: ["찌개", "전골"], emoji: "🍲" },
  { keywords: ["국밥", "탕국"], emoji: "🥘" },
  { keywords: ["탕", "국", "수프", "스프", "죽", "스튜"], emoji: "🥘" },
  { keywords: ["샐러드", "포케"], emoji: "🥗" },
  { keywords: ["샌드위치", "버거", "핫도그"], emoji: "🥪" },
  { keywords: ["피자"], emoji: "🍕" },
  { keywords: ["타코", "부리또", "파히타"], emoji: "🌮" },
  { keywords: ["카레", "커리"], emoji: "🍛" },
  { keywords: ["떡볶이"], emoji: "🍢" },
  { keywords: ["스테이크"], emoji: "🥩" },
  { keywords: ["볶음", "부침", "전", "구이", "튀김", "찜", "오믈렛", "계란말이"], emoji: "🍳" },
  { keywords: ["케이크", "파이"], emoji: "🎂" },
  { keywords: ["쿠키", "마카롱", "크래커"], emoji: "🍪" },
  { keywords: ["아이스크림", "젤라또"], emoji: "🍦" },
];

// 요리 대표 이모지 조회 (코드 매핑 → AI 이모지 → fallback)
export function getDishEmoji(title: string, cookingMethod?: string | null, aiEmoji?: string | null): string {
  const text = `${title} ${cookingMethod ?? ""}`;

  for (const { keywords, emoji } of DISH_PATTERNS) {
    if (keywords.some((kw) => text.includes(kw))) return emoji;
  }

  if (aiEmoji) return aiEmoji;
  return "🍽️";
}
