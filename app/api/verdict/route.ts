import { NextRequest, NextResponse } from "next/server";
import { getIngredientEmoji } from "@/lib/emoji-map";
import { Ingredient, ReplacementStatus } from "@/lib/types";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.5-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const SYSTEM_PROMPT = `당신은 한국어 레시피 맞춤화 전문가입니다. 사용자가 없는 재료들에 대해 맞춤 레시피를 생성하세요.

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
    {"name": string, "amount": string | null, "category": "main" | "seasoning" | "other", "emoji": string | null, "is_key_ingredient": boolean}
  ],
  "final_steps": string[],
  "tips": string[],
  "warnings": string[]
}

절대 규칙:
- "확정된 처리 방법"이 명시된 없는 재료는 반드시 그 방법을 따른다. 임의로 다른 재료를 추가하거나 추천하지 않는다.
- final_ingredients에 "현재 보유 재료"와 "확정된 대체재" 이외의 재료를 추가하지 않는다.
- "없는 재료" 목록에 있는 재료는 다른 "없는 재료"의 대체재로 절대 추천하지 않는다.

판정 기준 (확정 처리 방법이 없는 재료에만 적용):
- "essential": 이 재료 없이는 완성 불가 → replacements 빈 배열, reason에 이유 설명
- "substitute": 대체 가능 → 구체적 한국어 대체재 이름과 분량 제시 (현재 없는 재료 목록에 있는 재료 제외)
- "optional": 생략 가능 → replacements 빈 배열
- "method_change": 도구/조리법 변경으로 해결 → reason에 변경 방법을, tool에 필요 도구 명시
- "uncertain": 판단 불가 → replacements 빈 배열

final_ingredients 필수 규칙:
1. 사용자가 보유한 기존 재료는 원래 이름과 수량으로 그대로 포함
2. 확정 처리 방법이 "대체재 사용"인 경우 → 명시된 대체재로 교체
3. 확정 처리 방법이 "생략"이거나 optional/uncertain/essential인 경우 → 목록에서 제외
4. 확정 처리 방법이 "조리법 변경"인 경우 → 목록에서 제외
5. 중복 재료 통합 규칙:
   - 대체재 이름이 기존 재료와 동일하거나 같은 종류(예: 간장/진간장/양조간장)인 경우 → 기존 재료로 통합, 수량 증량
   - 예시: 기존 "진간장 1큰술" + 대체재 "간장 1/2큰술" → "진간장 1½큰술"로 통합
6. 최종 목록에 중복 재료가 없어야 함

is_key_ingredient 규칙:
- 원본 재료의 is_key_ingredient 값을 그대로 유지
- is_key_ingredient: true인 재료가 대체된 경우 → 대체재에도 is_key_ingredient: true 설정
- is_key_ingredient: true인 재료가 생략된 경우 → final_ingredients에서 제외 (is_key_ingredient: true 개수 감소)
- is_key_ingredient: true인 재료에만 emoji 부여, 나머지는 null
- 전체 is_key_ingredient: true 개수는 4개를 초과하지 않음

final_steps 규칙:
- 확정된 대체재가 적용된 조리 단계로 재작성
- 없는 재료를 언급하는 단계는 그 재료를 빼거나 확정 대체재 이름으로 수정
- 번호 없이 각 단계를 친근하고 간결한 해요체로 작성
  말투 규칙: '~해요' 형식 사용 (예: 볶아요, 넣어요, 섞어요, 익혀요, 끓여요)
  '~합니다', '~해 주세요', '~한다', '~하기' 금지
  한 단계에는 하나의 주요 행동을 중심으로 구성
  재료 목록(final_ingredients)과 동일한 명칭 사용
  조리 시간·불 세기·수량 등 핵심 정보 유지

tips: 실제 조리에 도움이 되는 추가 조언 (1~3개, 없으면 빈 배열). 해요체로 작성. 조리 단계와 동일한 내용 반복 금지.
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
      replacementStatus = {},
    }: {
      excludedIds: string[];
      ingredients: Ingredient[];
      steps: string[];
      title: string;
      replacementStatus: Record<string, ReplacementStatus>;
    } = body;

    if (excludedIds.length === 0) {
      return NextResponse.json({ error: "no_excluded_ingredients" }, { status: 400 });
    }

    const excludedIngredients = ingredients.filter((i) => excludedIds.includes(i.id));
    const keptIngredients = ingredients.filter((i) => !excludedIds.includes(i.id));

    // 각 제외 재료의 확정 처리 방법 결정
    const keptNames = new Set(keptIngredients.map((i) => i.name));
    const confirmedSubstituteNames = new Set<string>();

    type ConfirmedAction =
      | { type: "substitute"; name: string; amount: string | null }
      | { type: "omit" }
      | { type: "method_change" }
      | { type: "undecided" };

    const confirmedActions = new Map<string, ConfirmedAction>();

    for (const ing of excludedIngredients) {
      const si = ing.substitute_info;
      if (!si) {
        confirmedActions.set(ing.id, { type: "undecided" });
        continue;
      }

      if (si.judgement === "substitute") {
        // 사용자가 "있어요"를 선택한 대체재 찾기
        const haveRep = si.replacements.find((r) => replacementStatus[r.name] === "have");
        if (haveRep) {
          confirmedSubstituteNames.add(haveRep.name);
          confirmedActions.set(ing.id, { type: "substitute", name: haveRep.name, amount: haveRep.amount });
        } else if (si.can_omit) {
          confirmedActions.set(ing.id, { type: "omit" });
        } else {
          confirmedActions.set(ing.id, { type: "undecided" });
        }
      } else if (si.judgement === "optional") {
        confirmedActions.set(ing.id, { type: "omit" });
      } else if (si.judgement === "method_change") {
        confirmedActions.set(ing.id, { type: "method_change" });
      } else {
        confirmedActions.set(ing.id, { type: "undecided" });
      }
    }

    // 없는 재료 컨텍스트 — 확정 처리 방법 명시
    const excludedContext = excludedIngredients.map((i) => {
      const action = confirmedActions.get(i.id);
      let actionDesc = "";
      if (action?.type === "substitute") {
        actionDesc = `\n  → 확정된 처리 방법: ${action.name}${action.amount ? ` ${action.amount}` : ""}로 대체 (사용자 보유 확인 완료 — 이 재료만 사용하고 다른 재료 추가 금지)`;
      } else if (action?.type === "omit") {
        actionDesc = `\n  → 확정된 처리 방법: 생략 (final_ingredients에서 제외)`;
      } else if (action?.type === "method_change") {
        actionDesc = `\n  → 확정된 처리 방법: 조리법 변경 (final_ingredients에서 제외)`;
      } else {
        actionDesc = `\n  → 확정된 처리 방법 없음 — 위 판정 기준에 따라 판단`;
      }
      return `[${i.id}] ${i.name} | 중요도: ${i.importance ?? "unknown"} | ${i.importance_reason ?? ""}${actionDesc}`;
    }).join("\n\n");

    const recipeContext = `레시피: ${title}

전체 재료 목록 (ID | 이름 | 수량 | 분류 | 중요도 | 설명):
${ingredients.map((i) => `[${i.id}] ${i.name} | ${i.amount ?? "적당량"} | ${i.category} | ${i.importance ?? "unknown"} | ${i.importance_reason ?? ""}`).join("\n")}

현재 보유 재료:
${keptIngredients.map((i) => `[${i.id}] ${i.name} ${i.amount ?? ""}`).join("\n")}

없는 재료 및 확정된 처리 방법:
${excludedContext}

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

    if (response.status === 503) {
      return NextResponse.json({ error: "service_unavailable" }, { status: 503 });
    }

    if (!response.ok) {
      const errBody = await response.text();
      console.error(`Gemini verdict ${response.status}:`, errBody.slice(0, 200));
      return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) {
      return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
    }

    const verdict = JSON.parse(content);

    // final_ingredients 검증: 허용 재료(보유 + 확정 대체재) 이외의 재료 차단
    if (Array.isArray(verdict.final_ingredients)) {
      const allowedNames = new Set([...keptNames, ...confirmedSubstituteNames]);
      const invalidItems: string[] = verdict.final_ingredients
        .filter((fi: { name: string }) => !allowedNames.has(fi.name))
        .map((fi: { name: string }) => fi.name);

      if (invalidItems.length > 0) {
        console.error("Verdict validation failed — unauthorized ingredients:", invalidItems);
        return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
      }

      // 주재료 이모지 코드 기반 정규화
      verdict.final_ingredients = verdict.final_ingredients.map((fi: { name?: string; is_key_ingredient?: boolean; emoji?: string | null; [key: string]: unknown }) => ({
        ...fi,
        emoji: fi.is_key_ingredient === true ? getIngredientEmoji(fi.name ?? "", fi.emoji) : null,
      }));
    }

    return NextResponse.json(verdict);
  } catch (err) {
    console.error("Verdict route error:", err);
    return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
  }
}
