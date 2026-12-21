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

  // 케첩
  "케첩": "🥫", "케찹": "🥫",
  "토마토케첩": "🥫", "토마토 케첩": "🥫",
  "ketchup": "🥫", "catsup": "🥫",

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
  { keyword: "케첩", emoji: "🥫" },
  { keyword: "케찹", emoji: "🥫" },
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

// 단음절·이음절 접미 용어는 접두 등장 시 오탐을 방지하기 위해 어말 위치 한정 매칭
const SUFFIX_ONLY_DISH_KW = new Set(["국", "탕", "죽", "전"]);

function matchesDishKeyword(text: string, keyword: string): boolean {
  if (!text.includes(keyword)) return false;
  // 단음절 접미 키워드: "탕수육"에서 "탕", "전복죽"에서 "전"이 오탐하지 않도록
  // 어말이거나 뒤에 공백이 오는 경우만 허용
  if (SUFFIX_ONLY_DISH_KW.has(keyword)) {
    return text.endsWith(keyword) || text.includes(`${keyword} `);
  }
  return true;
}

// 요리 유형 → 이모지: 구체적·특수 유형을 먼저, 일반 조리법을 나중에 배치
const DISH_PATTERNS: Array<{ keywords: string[]; emoji: string }> = [
  // 파스타류 — 요리명(나폴리탄·까르보나라 등)도 포함 (볶음파스타도 파스타로 — 볶음보다 먼저)
  { keywords: ["파스타", "스파게티", "뇨끼", "리가토니", "펜네", "페투치네",
               "나폴리탄", "까르보나라", "알리오올리오", "알리오 올리오", "봉골레", "아라비아타", "페스토파스타",
               "라자냐", "라자니아", "오일파스타"], emoji: "🍝" },
  // 국수·면류 (볶음우동도 🍜 — 볶음보다 먼저)
  { keywords: ["라면", "우동", "소바", "냉면", "쌀국수", "짜장면", "짬뽕", "비빔면", "볶음면"], emoji: "🍜" },
  { keywords: ["국수"], emoji: "🍜" },
  // 덮밥·카레류
  { keywords: ["덮밥", "비빔밥", "오므라이스", "카레", "커리"], emoji: "🍛" },
  // 볶음밥·리조또·파에야·떡볶이 (볶음밥이 볶음보다 먼저)
  { keywords: ["볶음밥", "리조또", "파에야", "떡볶이"], emoji: "🥘" },
  // 생선 복합 키워드 (볶음·조림보다 먼저 — 생선조림이 🥘가 되지 않도록)
  { keywords: ["생선구이", "생선조림", "생선찜", "생선전", "생선튀김",
               "고등어구이", "고등어조림", "연어구이", "연어조림", "참치구이"], emoji: "🐟" },
  // 볶음·조림·무침
  { keywords: ["볶음", "조림", "무침"], emoji: "🥘" },
  // 찌개·전골 (전골을 전보다 먼저)
  { keywords: ["찌개", "전골"], emoji: "🍲" },
  // 팬케이크 (케이크보다 먼저 — "바나나팬케이크"가 🍰가 되지 않도록)
  { keywords: ["팬케이크", "핫케이크", "와플"], emoji: "🥞" },
  // 케이크·파이·쿠키 (오트밀보다 먼저 — "오트밀쿠키"가 🥣가 되지 않도록)
  { keywords: ["케이크", "파이"], emoji: "🍰" },
  { keywords: ["쿠키", "마카롱", "크래커"], emoji: "🍪" },
  // 죽·오트밀 (국보다 먼저 배치 — 죽은 suffix-only 매칭)
  { keywords: ["죽", "오트밀", "포리지"], emoji: "🥣" },
  // 국·탕·국밥·수프·스튜 (suffix-only 매칭으로 "탕수육"·"국수" 오탐 차단)
  { keywords: ["탕", "국", "국밥", "수프", "스프", "스튜"], emoji: "🍲" },
  // 샐러드·포케
  { keywords: ["샐러드", "포케"], emoji: "🥗" },
  // 샌드위치
  { keywords: ["샌드위치", "버거", "핫도그"], emoji: "🥪" },
  // 토스트
  { keywords: ["토스트"], emoji: "🍞" },
  // 피자
  { keywords: ["피자"], emoji: "🍕" },
  // 타코
  { keywords: ["타코", "부리또", "파히타"], emoji: "🌮" },
  // 만두
  { keywords: ["만두", "교자", "딤섬"], emoji: "🥟" },
  // 김밥·주먹밥
  { keywords: ["김밥", "주먹밥"], emoji: "🍙" },
  // 아이스크림
  { keywords: ["아이스크림", "젤라또"], emoji: "🍦" },
  // 스무디·셰이크
  { keywords: ["스무디", "셰이크", "주스"], emoji: "🥤" },
  // 스테이크
  { keywords: ["스테이크"], emoji: "🥩" },
  // 계란/달걀 특정 요리 (오믈렛, 계란말이)
  { keywords: ["계란말이", "달걀말이", "오믈렛", "계란찜", "달걀찜", "스크램블"], emoji: "🍳" },
];

// 요리 대표 이모지 조회 (요리 유형 → 재료+조리법 조합 → AI 이모지 → fallback)
export function getDishEmoji(title: string, cookingMethod?: string | null, aiEmoji?: string | null): string {
  const text = `${title} ${cookingMethod ?? ""}`.trim();

  // 1단계: 요리 유형 키워드 매칭
  for (const { keywords, emoji } of DISH_PATTERNS) {
    if (keywords.some((kw) => matchesDishKeyword(text, kw))) return emoji;
  }

  // 2단계: 재료 + 조리법 조합 (특정 dish type 키워드가 없는 경우)
  if (/치킨/.test(text)) return "🍗";
  if (/닭/.test(text) && /구이|강정|갈비|꼬치|튀김|찜/.test(text)) return "🍗";
  if (/고등어|연어|참치|명태|대구|삼치|갈치|조기|도미|아귀|복어|가자미|생선/.test(text) &&
      /구이|조림|찜|튀김/.test(text)) return "🐟";
  if (/목살|삼겹살|갈비|등심|안심|채끝/.test(text) && /구이/.test(text)) return "🥩";
  if (/계란|달걀/.test(text) && /말이|부침|볶음|프라이/.test(text)) return "🍳";

  // 3단계: 일반 조리법 (suffix-only "전" 포함)
  if (matchesDishKeyword(text, "전") || /구이|부침|튀김|찜/.test(text)) return "🍳";

  if (aiEmoji) return aiEmoji;
  return "🍽️";
}
