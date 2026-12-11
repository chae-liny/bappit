import { NextRequest, NextResponse } from "next/server";
import { Ingredient } from "@/lib/types";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

const SYSTEM_PROMPT = `당신은 한국어 레시피 맞춤화 전문가입니다. 사용자가 없는 재료들에 대해 대체재를 제안하고 맞춤 레시피를 생성하세요.

다음 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
{
  "changes": [
    {
      "ingredient_id": string,
      "judgement": "essential" | "substitute" | "optional" | "uncertain" | "method_change",
      "replacements": [{"name": string, "amount": string | null, "emoji": string | null}],
      "reason": string,
      "taste_note": string | null,
      "tool": {"name": string} | null
    }
  ],
  "final_ingredients": [
    {"name": string, "amount": string | null, "category": "main" | "seasoning" | "other", "emoji": string | null}
  ],
  "final_steps": string[],
  "tips": string[],
  "warnings": string[]
}

판정 규칙:
- "essential": 요리 완성에 반드시 필요 → replacements는 빈 배열
- "substitute": 대체 가능 → 구체적 대체재와 분량 제시
- "optional": 생략 가능 → replacements는 빈 배열
- "method_change": 도구/조리법 변경으로 해결 → reason에 변경 방법 설명
- "uncertain": 판단 불가

final_ingredients 규칙:
- 사용자가 보유한 기존 재료는 그대로 포함
- 없는 재료는 대체재로 교체 (optional/essential은 제외)
- 중복 재료 통합 (예: 간장+기존 진간장 → 진간장 증량)
- 카테고리 유지

final_steps 규칙:
- 대체재가 적용된 조리 단계로 재작성
- 조리법 변경이 있으면 해당 단계 수정
- 모든 텍스트는 한국어로 작성`;

export async function POST(req: NextRequest) {
  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: "API key not configured" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const {
      excludedIds = [],
      ingredients = [],
      steps = [],
      title = "",
    }: {
      excludedIds: string[];
      ingredients: Ingredient[];
      steps: string[];
      title: string;
    } = body;

    const excludedIngredients = ingredients.filter((i) => excludedIds.includes(i.id));
    const keptIngredients = ingredients.filter((i) => !excludedIds.includes(i.id));

    const recipeContext = `레시피: ${title}

전체 재료 목록:
${ingredients.map((i) => `- [${i.id}] ${i.name} ${i.amount ?? ""} (${i.category}, 중요도: ${i.importance ?? "unknown"})`).join("\n")}

조리 순서:
${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

사용자가 없는 재료 (ID):
${excludedIngredients.map((i) => `- [${i.id}] ${i.name}: ${i.importance_reason ?? ""}`).join("\n")}

보유 중인 재료:
${keptIngredients.map((i) => `- [${i.id}] ${i.name} ${i.amount ?? ""}`).join("\n")}`;

    const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: `${SYSTEM_PROMPT}\n\n${recipeContext}` }],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
          maxOutputTokens: 4096,
        },
      }),
    });

    if (!response.ok) {
      console.error("Gemini verdict error:", await response.text());
      return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) {
      return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
    }

    const verdict = JSON.parse(content);
    return NextResponse.json(verdict);
  } catch (err) {
    console.error("Verdict route error:", err);
    return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
  }
}
