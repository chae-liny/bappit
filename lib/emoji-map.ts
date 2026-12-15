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
  { suffix: "알", emoji: "🥚" },      // 연어알, 날치알 등
  { suffix: "새우", emoji: "🍤" },
];

// 포함 기반 매핑 (정확한 일치·접미사 없을 때 적용, 명칭 변형 대응)
const CONTAINS_MAP: Array<{ keyword: string; emoji: string }> = [
  { keyword: "베이컨", emoji: "🥓" },
  { keyword: "삼겹살", emoji: "🥓" },
  { keyword: "소시지", emoji: "🌭" },
  { keyword: "닭가슴", emoji: "🍗" },
  { keyword: "닭다리", emoji: "🍗" },
  { keyword: "닭날개", emoji: "🍗" },
  { keyword: "돼지", emoji: "🥩" },
  { keyword: "소고기", emoji: "🥩" },
  { keyword: "쇠고기", emoji: "🥩" },
  { keyword: "달걀", emoji: "🥚" },
  { keyword: "계란", emoji: "🥚" },
  { keyword: "토마토", emoji: "🍅" },
  { keyword: "감자", emoji: "🥔" },
  { keyword: "고구마", emoji: "🍠" },
  { keyword: "양파", emoji: "🧅" },
  { keyword: "대파", emoji: "🌿" },
  { keyword: "마늘", emoji: "🧄" },
  { keyword: "당근", emoji: "🥕" },
  { keyword: "시금치", emoji: "🥬" },
  { keyword: "배추", emoji: "🥬" },
  { keyword: "상추", emoji: "🥬" },
  { keyword: "양배추", emoji: "🥬" },
  { keyword: "피망", emoji: "🫑" },
  { keyword: "파프리카", emoji: "🫑" },
  { keyword: "고추", emoji: "🌶️" },
  { keyword: "브로콜리", emoji: "🥦" },
  { keyword: "오이", emoji: "🥒" },
  { keyword: "애호박", emoji: "🥒" },
  { keyword: "콩나물", emoji: "🌱" },
  { keyword: "숙주", emoji: "🌱" },
  { keyword: "두부", emoji: "🥣" },
  { keyword: "김치", emoji: "🥬" },
  { keyword: "오징어", emoji: "🦑" },
  { keyword: "조개", emoji: "🦪" },
  { keyword: "바지락", emoji: "🦪" },
  { keyword: "홍합", emoji: "🦪" },
  { keyword: "문어", emoji: "🐙" },
  { keyword: "꽃게", emoji: "🦀" },
  { keyword: "참치", emoji: "🐟" },
  { keyword: "연어", emoji: "🐟" },
  { keyword: "고등어", emoji: "🐟" },
  { keyword: "명태", emoji: "🐟" },
  { keyword: "우유", emoji: "🥛" },
  { keyword: "생크림", emoji: "🥛" },
  { keyword: "버터", emoji: "🧈" },
  { keyword: "밥", emoji: "🍚" },
  { keyword: "쌀", emoji: "🍚" },
  { keyword: "떡", emoji: "🍢" },
  { keyword: "라면", emoji: "🍜" },
  { keyword: "국수", emoji: "🍜" },
  { keyword: "파스타", emoji: "🍝" },
  { keyword: "스파게티", emoji: "🍝" },
  { keyword: "빵", emoji: "🍞" },
  { keyword: "아보카도", emoji: "🥑" },
  { keyword: "레몬", emoji: "🍋" },
  { keyword: "사과", emoji: "🍎" },
  { keyword: "딸기", emoji: "🍓" },
  { keyword: "망고", emoji: "🥭" },
  { keyword: "바나나", emoji: "🍌" },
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

  // 3. 포함 매핑 (명칭 변형 대응)
  for (const { keyword, emoji } of CONTAINS_MAP) {
    if (n.includes(keyword)) return emoji;
  }

  // 4. AI가 선정한 이모지 유지 (매핑 없는 재료)
  if (aiEmoji && aiEmoji.trim()) return aiEmoji;

  // 5. Fallback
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
