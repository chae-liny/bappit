import { NextRequest, NextResponse } from "next/server";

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
      "importance": "essential" | "substitutable" | "optional" | "uncertain",
      "importance_reason": string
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
- emoji: 요리를 나타내는 단일 이모지 (없으면 null)
- ingredients: 원본 레시피에 기재된 순서 그대로 i1, i2, ... ID 부여 (순서 변경 금지)
- category: 주재료 → "main", 양념/소스/기름/향신료 → "seasoning", 기타 → "other"
- ingredients[].emoji: category가 "main"인 재료에만 단일 이모지 부여, "seasoning"·"other"는 반드시 null
- importance:
  "essential" = 이 재료 없이는 요리 완성 불가 (보수적으로 분류)
  "substitutable" = 역할은 있지만 대체 가능
  "optional" = 생략해도 완성 가능
  "uncertain" = 정보 부족으로 판단 불가
- importance_reason: 1~2문장 한국어 설명 (왜 필수/대체 가능/생략 가능한지)
- cook_time: 레시피에 명시된 경우 그 값 사용, 없으면 재료 양·조리 단계 수·조리법을 보고 합리적으로 추정하여 "약 N분" 또는 "약 N시간" 형식으로 반드시 채움 (null 금지)
- serving_size: 레시피에 명시된 경우 그 값 사용, 없으면 재료 분량을 보고 합리적으로 추정하여 "N인분" 형식으로 반드시 채움 (null 금지)
- steps: 번호 없이 순서대로 나열. 각 단계는 완전한 한국어 문장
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

    // main 외 재료 emoji 강제 제거 (AI 무시 방어)
    if (Array.isArray(extraction.ingredients)) {
      extraction.ingredients = extraction.ingredients.map((ing: { category?: string; emoji?: string | null; [key: string]: unknown }) => ({
        ...ing,
        emoji: ing.category === "main" ? (ing.emoji ?? null) : null,
      }));
    }

    return NextResponse.json(extraction);
  } catch (err) {
    console.error("Extract route error:", err);
    return NextResponse.json({ error: "extraction_failed" }, { status: 500 });
  }
}
