import { NextRequest, NextResponse } from "next/server";
import { Ingredient } from "@/lib/types";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-2.0-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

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

판정 기준:
- "essential": 이 재료 없이는 완성 불가 → replacements 빈 배열, reason에 이유 설명
- "substitute": 대체 가능 → 구체적 한국어 대체재 이름과 분량 제시 (가능하면 1~3개)
- "optional": 생략 가능 → replacements 빈 배열
- "method_change": 도구/조리법 변경으로 해결 → reason에 변경 방법을, tool에 필요 도구 명시
- "uncertain": 판단 불가 → replacements 빈 배열

final_ingredients 필수 규칙:
1. 사용자가 보유한 기존 재료는 원래 이름과 수량으로 그대로 포함
2. 없는 재료 중 "substitute" 판정 → 대체재로 교체
3. 없는 재료 중 "optional"/"uncertain"/"essential" → 목록에서 제외
4. 없는 재료 중 "method_change" → 목록에서 제외 (조리법 변경으로 불필요)
5. 중복 재료 통합 규칙:
   - 대체재 이름이 기존 재료와 동일하거나 같은 종류(예: 간장/진간장/양조간장)인 경우 → 기존 재료로 통합, 수량 증량
   - 여러 대체재 중 동일 재료가 중복되는 경우 → 한 번만 표시, 수량 합산
   - 예시: 기존 "진간장 1큰술" + 대체재 "간장 1/2큰술" → "진간장 1½큰술"로 통합
6. 최종 목록에 중복 재료가 없어야 함

final_steps 규칙:
- 대체재가 적용된 조리 단계로 재작성
- 조리법 변경이 있으면 해당 단계를 새 방법으로 교체
- 제외된 재료를 언급하는 단계는 그 재료를 빼거나 대체재 이름으로 수정
- 번호 없이 각 단계를 완전한 한국어 문장으로 작성

tips: 맞춤 레시피에 도움이 되는 추가 조언 (1~3개, 없으면 빈 배열)
warnings: 주의사항 (알레르기, 조리 위험 등, 없으면 빈 배열)
모든 텍스트는 한국어로 작성`;

export async function POST(req: NextRequest) {
  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: "api_key_missing" }, { status: 500 });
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

    if (excludedIds.length === 0) {
      return NextResponse.json({ error: "no_excluded_ingredients" }, { status: 400 });
    }

    const excludedIngredients = ingredients.filter((i) => excludedIds.includes(i.id));
    const keptIngredients = ingredients.filter((i) => !excludedIds.includes(i.id));

    const recipeContext = `레시피: ${title}

전체 재료 목록 (ID | 이름 | 수량 | 분류 | 중요도 | 설명):
${ingredients.map((i) => `[${i.id}] ${i.name} | ${i.amount ?? "적당량"} | ${i.category} | ${i.importance ?? "unknown"} | ${i.importance_reason ?? ""}`).join("\n")}

현재 보유 재료:
${keptIngredients.map((i) => `[${i.id}] ${i.name} ${i.amount ?? ""}`).join("\n")}

없는 재료 (대체재/생략 여부 판단 필요):
${excludedIngredients.map((i) => `[${i.id}] ${i.name} | 중요도: ${i.importance ?? "unknown"} | ${i.importance_reason ?? ""}`).join("\n")}

원본 조리 순서:
${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`;

    const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${SYSTEM_PROMPT}\n\n${recipeContext}` }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
          maxOutputTokens: 4096,
        },
      }),
    });

    if (response.status === 429) {
      return NextResponse.json({ error: "quota_exceeded" }, { status: 429 });
    }

    if (!response.ok) {
      const body = await response.text();
      console.error(`Gemini verdict ${response.status}:`, body.slice(0, 200));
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
