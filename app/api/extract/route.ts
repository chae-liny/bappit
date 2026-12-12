import { NextRequest, NextResponse } from "next/server";
import { getDishEmoji, getIngredientEmoji } from "@/lib/emoji-map";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.5-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM_PROMPT = `당신은 한국어 레시피 추출 전문가입니다. 제공된 레시피 이미지 또는 텍스트에서 구조화된 정보를 추출하세요.

다음 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
{
  "status": "complete" | "partial" | "unreadable" | "multiple_recipes",
  "title": string | null,
  "emoji": string | null,
  "intro": string | null,
  "cook_time": string | null,
  "serving_size": string | null,
  "cooking_method": string | null,
  "ingredients": [
    {
      "id": "i1",
      "name": string,
      "amount": string | null,
      "category": "main" | "seasoning" | "other",
      "emoji": string | null,
      "is_key_ingredient": boolean,
      "importance": "essential" | "substitutable" | "optional" | "uncertain",
      "importance_reason": string,
      "substitute_info": {
        "judgement": "substitute" | "optional" | "method_change" | "uncertain",
        "replacements": [{"name": string, "amount": string | null}],
        "guidance": string,
        "taste_note": string | null,
        "tool": string | null,
        "can_omit": boolean,
        "omit_note": string | null,
        "method_change_fallback": string | null
      } | null
    }
  ],
  "steps": string[],
  "source_tips": string[],
  "source": string | null,
  "warnings": string[]
}

규칙:
- status: 모든 정보 추출 가능 → "complete", 일부 누락 → "partial", 레시피 판독 불가 → "unreadable", 여러 레시피 감지 → "multiple_recipes"
- 레시피가 아닌 이미지/텍스트이면 status를 "unreadable"로 반환
- emoji: 완성된 요리 유형을 나타내는 단일 이모지
  조리 방식·유형 우선: 볶음/부침/전/찜→🍳, 찌개/전골→🍲, 국/탕/수프→🥘, 덮밥/비빔밥/볶음밥→🍚, 면/라면/국수→🍜, 파스타→🍝, 샐러드→🥗, 카레→🍛, 피자→🍕, 샌드위치/버거→🥪
  개별 식재료 이모지보다 완성된 요리 유형 이모지를 우선 사용. 적절한 요리 유형 이모지가 없으면 🍽️
- ingredients: 원본 레시피에 기재된 순서 그대로 i1, i2, ... ID 부여 (순서 변경 금지)
- category: 주재료 → "main", 양념/소스/기름/향신료 → "seasoning", 기타 → "other"
- is_key_ingredient: 아래 단계별 기준을 순서대로 적용하여 판단 (true/false)
  선정 기준 (해당하면 true):
    1단계 필수: category가 "main"이고 importance가 "essential"인 재료 → 반드시 true
    2단계 조건부: category가 "main"이고 importance가 "substitutable"인 재료이면서 요리의 주요 구성 재료인 경우
    3단계 조건부: category가 "other"이고 importance가 "essential"인 재료 (두부·달걀 등 요리의 핵심 단백질·베이스)
    4단계 예외: category가 "seasoning"이고 importance가 "essential"이며 해당 요리 정체성을 결정하는 소스/양념 (예: 고추장찌개의 고추장)
  제외 기준 (다음에 해당하면 false):
    - 조리용 기름(식용유·참기름 등), 물, 소금·후추 등 기본 조미료, 장식용 고명
    - 위 1~4단계 기준을 충족하지 않는 모든 재료
  개수: 1~4개. 기준을 충족하는 재료가 없으면 모두 false. 기준 미달 재료로 개수를 채우지 않음
  순서: 원본 레시피 등장 순서(ID 오름차순) 기준으로 판단
  예시 — 계란찜: 달걀만 true, 목살 김치찜: 목살·김치·두부 true, 팽이버섯 계란덮밥: 팽이버섯·달걀·밥 true
- ingredients[].emoji: is_key_ingredient가 true인 재료에만 단일 이모지 부여
  1순위: 실제 식재료와 정확히 일치하는 이모지 (계란/달걀→🥚, 토마토→🍅, 감자→🥔, 닭→🍗, 소고기→🥩)
  2순위: 동일 범주 이모지 (팽이버섯→🍄, 닭가슴살→🍗, 갈비살→🥩)
  3순위: 특성을 표현하는 이모지
  4순위: 🥣 (적절한 이모지가 없을 때)
  가공식품/복합 재료에 원재료 이모지 사용 금지: 케첩→🍅 불가, 두부→🧀 불가, 간장→🫘 불가, 고추장→🌶️ 불가
  is_key_ingredient가 false인 재료는 반드시 null
- importance:
  "essential" = 이 재료 없이는 요리 완성 불가 (보수적으로 분류)
  "substitutable" = 역할은 있지만 대체 가능
  "optional" = 생략해도 완성 가능
  "uncertain" = 정보 부족으로 판단 불가
- importance_reason: 이 재료의 역할을 1문장으로 설명 (왜 필수/대체/생략 가능한지 이유)
- substitute_info: importance가 "essential"이면 null. 나머지는 반드시 채움
  substitute_info.judgement 선택 기준:
    "substitute" = 레시피 내 다른 재료 또는 흔한 재료로 대체 가능
    "optional" = 대체 없이 생략해도 완성 가능
    "method_change" = 재료 없이 조리 방법 변경으로 해결 가능
    "uncertain" = 적절한 대체·생략 방법을 확신할 수 없음
  substitute_info.replacements:
    "substitute"일 때 가장 적합한 대체재 1개만 제시. 단일 재료 또는 조합 모두 1개 엔트리로 묶을 것
    조합 대체인 경우 하나의 엔트리로 묶어 제시 (예: {name: "간장+설탕", amount: "1/2큰술·1/4작은술"})
    레시피 내 다른 재료를 우선, 순환 추천 금지 (없는 재료를 서로의 대체재로 추천하지 않음)
    "optional"·"method_change"·"uncertain"일 때 빈 배열
  substitute_info.guidance:
    대체 또는 생략 방법 + 맛·향·식감·색감의 유의미한 변화 + 중요한 조리 조건·주의사항을 하나의 설명으로 작성
    재료의 역할 설명이 아니라 구체적인 행동 지침을 중심으로 작성할 것
    상단에 표시되는 재료명·수량을 불필요하게 반복하지 않음 (문맥상 필요한 경우 제외)
    추상적 수식어, 의미 중복 문장 금지. 유의미한 변화가 없으면 억지로 추가하지 않음
    변화가 불확실한 경우 "~할 수 있어요" 형식 사용
    "substitute" 단일 재료: 사용 방법과 주요 변화 중심 1~3문장
    "substitute" 조합 대체: 조합 사용 방법 + 주요 변화 + 주의사항 2~3문장
    "optional": 생략 가능 이유와 영향 1~2문장
    "method_change": 구체적인 변경 방법·조리 조건·결과 차이 1~2문장
    추천하지 않은 다른 재료를 guidance에 포함하지 않음
    예시(substitute 단일): "청양고추를 잘게 다져 넣어주세요. 매운맛은 살릴 수 있지만 붉은 색감은 줄어들어요."
    예시(substitute 조합): "세 재료를 섞어 굴소스 대신 넣어주세요. 굴소스 특유의 감칠맛은 약해질 수 있으니 간을 보면서 조금씩 넣어주세요."
    예시(optional): "생략해도 전체적인 맛에는 큰 영향이 없어요."
    예시(method_change): "코팅 팬에 물 2큰술을 넣고 볶으면 기름 없이도 완성할 수 있어요."
  substitute_info.taste_note: null로 작성 (맛·변화 정보는 guidance에 통합)
  substitute_info.tool: method_change 시 필요한 도구 이름 (없으면 null)
  substitute_info.can_omit:
    "substitute"일 때 필수: 대체재도 없을 경우 완전히 생략해도 요리가 완성되는지 여부 (true/false)
    "optional"일 때 반드시 true, "method_change"·"uncertain"일 때 false
  substitute_info.omit_note:
    can_omit이 true일 때 생략 시 맛·식감·완성도 변화를 간단히 1문장으로 작성 (없으면 null)
  substitute_info.method_change_fallback:
    "substitute"일 때 대체재가 없고 생략도 불가한 경우, 조리법 변경으로 해결 가능하면 그 방법을 1~2문장으로 작성 (없으면 null)
    "optional"·"method_change"·"uncertain"일 때 null
- cook_time: 레시피에 명시된 경우 그 값 사용, 없으면 재료 양·조리 단계 수·조리법을 보고 합리적으로 추정하여 "약 N분" 또는 "약 N시간" 형식으로 반드시 채움 (null 금지)
- serving_size: 레시피에 명시된 경우 그 값 사용, 없으면 재료 분량을 보고 합리적으로 추정하여 "N인분" 형식으로 반드시 채움 (null 금지)
- steps: 번호 없이 순서대로 나열. 각 단계는 친근하고 간결한 해요체로 작성
  말투 규칙: '~해요' 형식 사용 (예: 볶아요, 넣어요, 섞어요, 익혀요, 끓여요)
  '~합니다', '~해 주세요', '~한다', '~하기' 금지
  한 단계에는 하나의 주요 행동을 중심으로 구성
  불필요한 수식어·반복 표현 최소화, 조리 시간·불 세기·수량 등 핵심 정보는 유지
  재료 목록과 동일한 명칭 사용 (예: 목록에 '진간장'이면 단계에서도 '진간장')
- source_tips: 요리 과정·식사·보관과 직접 관련된 실용적인 팁만 포함. 해요체로 작성.
  다음은 절대 포함하지 않음:
  마무리 인사 (예: "맛있게 드세요", "꼭 만들어 드시길 바랍니다", "즐거운 식사 되세요")
  홍보·계정 언급 (예: "팔로우 해주세요", "레시피 더 보기")
  감사 표현 (예: "시청해 주셔서 감사합니다", "좋아요 부탁드려요")
  조리 단계와 동일한 내용 반복 금지
- 수량·단위 표기: 1큰술, 1작은술, 300ml, 2개, 1봉 등 일관된 형식 사용. 원본에 없는 수량을 임의로 추가하지 않음
- 모든 텍스트는 한국어로 작성`;

export async function POST(req: NextRequest) {
  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: "api_key_missing" }, { status: 500 });
  }

  try {
    const formData = await req.formData();
    const imageFile = formData.get("image") as File | null;
    const text = formData.get("text") as string | null;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let parts: any[];

    if (imageFile) {
      const bytes = await imageFile.arrayBuffer();
      const base64 = Buffer.from(bytes).toString("base64");
      const mimeType = imageFile.type || "image/jpeg";
      parts = [
        { inlineData: { mimeType, data: base64 } },
        { text: SYSTEM_PROMPT },
      ];
    } else if (text) {
      parts = [{ text: `${SYSTEM_PROMPT}\n\n레시피 텍스트:\n${text}` }];
    } else {
      return NextResponse.json({ error: "no_input" }, { status: 400 });
    }

    const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
          maxOutputTokens: 4096,
        },
      }),
    });

    // 할당량 초과
    if (response.status === 429) {
      return NextResponse.json({ error: "quota_exceeded" }, { status: 429 });
    }

    // 서비스 과부하
    if (response.status === 503) {
      return NextResponse.json({ error: "service_unavailable" }, { status: 503 });
    }

    if (!response.ok) {
      const body = await response.text();
      console.error(`Gemini extract ${response.status}:`, body.slice(0, 200));
      return NextResponse.json({ error: "extraction_failed" }, { status: 500 });
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) {
      return NextResponse.json({ error: "extraction_failed" }, { status: 500 });
    }

    const extraction = JSON.parse(content);

    // 레시피 판독 불가 → 400으로 반환
    if (extraction.status === "unreadable") {
      return NextResponse.json({ error: "unreadable" }, { status: 400 });
    }

    // is_key_ingredient 최대 4개 강제 + 이모지 코드 기반 정규화
    if (Array.isArray(extraction.ingredients)) {
      let keyCount = 0;
      extraction.ingredients = extraction.ingredients.map((ing: { name?: string; is_key_ingredient?: boolean; emoji?: string | null; [key: string]: unknown }) => {
        const isKey = ing.is_key_ingredient === true && keyCount < 4;
        if (isKey) keyCount++;
        const emoji = isKey ? getIngredientEmoji(ing.name ?? "", ing.emoji) : null;
        return { ...ing, is_key_ingredient: isKey, emoji };
      });
    }
    // 요리 대표 이모지 정규화
    extraction.emoji = getDishEmoji(
      extraction.title ?? "",
      extraction.cooking_method ?? null,
      extraction.emoji ?? null,
    );

    // source_tips에서 인사·홍보·감사 문구 필터링
    const TIP_BLOCKLIST = [
      /맛있게\s*드세요/,
      /즐거운\s*식사/,
      /꼭\s*만들어/,
      /팔로우/,
      /구독/,
      /좋아요/,
      /감사합니다/,
      /시청해/,
      /봐\s*주세요/,
      /응원해/,
    ];
    if (Array.isArray(extraction.source_tips)) {
      extraction.source_tips = extraction.source_tips.filter(
        (tip: string) => !TIP_BLOCKLIST.some((re) => re.test(tip))
      );
    }

    return NextResponse.json(extraction);
  } catch (err) {
    console.error("Extract route error:", err);
    return NextResponse.json({ error: "extraction_failed" }, { status: 500 });
  }
}
