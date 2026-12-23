import { COOKING_STEPS_VERSION, cookingPurposeHints, correctIngredientOcr, filterCookingTips, isCriticalStepIssue, isStepArray, joinDependentCookingSteps, missingUsageNotes, normalizeCookingSentence, sourceStepIssues } from "@/lib/cooking-steps";
import { NextRequest, NextResponse } from "next/server";
import { getDishEmoji, getIngredientEmoji } from "@/lib/emoji-map";
import { AI_MODEL, EXTRACT_CACHE_VERSION, GEMINI_BASE_URL, GEMINI_CALL_TIMEOUT_MS, GENERATION_CONFIG, TOTAL_BUDGET_MS } from "@/lib/ai-config";
import { isKeyIngredientBlocked } from "@/lib/key-ingredient-rules";
import { validateExtraction, detectImportanceContradictions, isSynonymOrHyponymSubstitute } from "@/lib/extract-validator";
import { buildSubstitutionDBPrompt } from "@/lib/substitution-db";
import { resolveIngredientSuggestion } from "@/lib/utils";

export const maxDuration = 120;

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = `${GEMINI_BASE_URL}/${AI_MODEL}:generateContent`;

const SYSTEM_PROMPT = `당신은 한국어 레시피 추출 전문가입니다. 제공된 레시피 이미지 또는 텍스트에서 구조화된 정보를 추출하세요.

여러 이미지가 제공된 경우, 이미지 순서대로 모든 내용을 하나의 레시피로 통합하세요:
- 여러 이미지에 걸쳐 등장하는 재료는 중복 없이 하나로 통합하세요. 단, 같은 재료가 조리 단계별로 나뉘어 사용되는 경우(예: 전처리용·볶음용으로 구분)는 역할을 반영해 하나의 항목으로 통합하세요.
- 이미지 간 이어지는 조리 순서를 유지하세요.
- 서로 다른 요리가 포함된 경우 하나의 레시피로 무리하게 합치지 말고 status를 "multiple_recipes"로 반환하세요.
- 원본에 없는 재료·분량·조리 방법을 임의로 추가하지 마세요.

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
      "suggested_amount": string | null,
      "category": "main" | "seasoning" | "other",
      "emoji": string | null,
      "is_key_ingredient": boolean,
      "importance": "essential" | "substitutable" | "optional" | "uncertain",
      "importance_reason": string,
      "substitute_info": {
        "judgement": "substitute" | "optional" | "method_change" | "uncertain",
        "replacements": [{"name": string, "amount": string | null}],
        "candidates": [
          {
            "priority": number,
            "replacements": [{"name": string, "amount": string | null}],
            "guidance": string,
            "taste_note": string | null
          }
        ],
        "guidance": string,
        "taste_note": string | null,
        "tool": string | null,
      "can_omit": boolean | null,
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
- 재료 분류 전 필수 분석 (레시피 전체 기준):
  ① 이 요리의 핵심 정체성(기본 구성·조리 원리·완성 형태)과 추가 변형 요소를 먼저 구분하세요.
     요리명 단독이 아닌 전체 재료·수량·조리 과정·완성 형태를 종합하여 판단하세요.
  ② 각 재료에 대해 "이 재료가 없다고 가정"하고 다음을 검토하세요:
     a) 요리의 핵심 정체성이 유지되는가?
     b) 구조·결합·응고·발효 등 핵심 조리 원리가 훼손되는가?
     c) 발생하는 변화가 단순 풍미·향·색상 감소인가, 요리 성립 자체에 영향인가?
     d) 현실적인 대체 방법 또는 조리법 변경이 가능한가?
     e) 일반적으로 이 재료 없이도 완성되는 요리인가?
  ③ 개별 재료와 역할을 반드시 분리하여 판단하세요:
     주재료 ≠ 필수 / 사용량 적음 ≠ 생략 가능 / 풍미 기여 ≠ 필수
- ingredients: 원본 레시피에 기재된 순서 그대로 i1, i2, ... ID 부여 (순서 변경 금지)
- category: 주재료 → "main", 양념/소스/기름/향신료 → "seasoning", 기타 → "other"
- is_key_ingredient: 레시피 카드의 시각적 강조용 메인 재료 여부. importance와 무관하게 독립적으로 판단 (true/false)
  판단 목적: 완성된 요리를 대표하는 메인 재료 카드 선정. 조리 가능 여부(importance)와 완전히 별개임
  선정 기준 — 다음 중 해당하면 true:
    · 요리명과 직접적으로 관련된 재료 (예: 나폴리탄의 파스타면·케첩, 김치찜의 김치, 계란찜의 달걀, 카레의 카레가루)
    · 완성된 요리에서 눈에 보이는 주요 구성 재료 중 요리의 뼈대가 되는 것 (단백질 공급원, 핵심 채소/재료)
    · 요리의 맛·색·특성을 결정하는 소스·양념·페이스트
      (나폴리탄의 케첩, 된장찌개의 된장, 카레의 카레가루, 마파두부의 두반장, 페스토 파스타의 바질페스토 등)
      ※ 소스·양념이라도 "이 소스 없이는 이 요리가 성립하지 않는다"면 반드시 true
  제외 기준 — 다음에 해당하면 반드시 false:
    · 물 — 조리에 필수이더라도 반드시 false (예외 없음)
    · 조리용 기름(식용유·참기름·버터 등), 소금·후추·간장·굴소스·맛술 등 범용 조미료, 장식용 고명
      단, 요리 자체의 주요 구성인 경우 예외 (예: 버터구이의 버터, 올리브오일 파스타의 올리브오일)
    · 풍미·향을 더하기 위한 보조 재료 및 풍미 채소 (편마늘·다진마늘·생강·청양고추·양파·대파 등)
      단, 해당 재료 자체가 요리의 주인공인 경우 예외 (예: 마늘구이·알리오올리오의 마늘, 양파볶음의 양파, 파전의 대파)
    · 선정 기준 중 하나도 해당하지 않는 재료
  importance와의 혼동 금지:
    · "essential"이라도 is_key_ingredient가 false일 수 있음 (예: 물, 소금, 양파)
    · "optional"이나 "substitutable"이라도 is_key_ingredient가 true일 수 있음 (예: 치즈, 버섯, 소스류)
    · is_key_ingredient는 요리의 시각적·구성적 역할을 기준으로 판단하고, importance는 조리 가능 여부를 기준으로 별도 판단
  개수: 1~4개. 기준을 충족하는 재료가 없으면 모두 false. 기준 미달 재료로 개수를 채우지 않음
  순서: 원본 레시피 등장 순서(ID 오름차순) 기준으로 판단
  예시 — 계란찜: 달걀만 true / 목살 김치찜: 목살·김치·두부 true
       나폴리탄: 파스타면·소시지·케첩 true (물·식용유·양파·굴소스·후추 모두 false)
       된장찌개: 두부·된장·돼지고기 true (물·양파·대파·마늘 모두 false)
       카레라이스: 닭고기·감자·카레가루 true (양파·당근·물·기름 모두 false)
- ingredients[].emoji: is_key_ingredient가 true인 재료에만 단일 이모지 부여
  1순위: 실제 식재료와 정확히 일치하는 이모지 (계란/달걀→🥚, 토마토→🍅, 감자→🥔, 닭→🍗, 소고기→🥩)
  2순위: 동일 범주 이모지 (팽이버섯→🍄, 닭가슴살→🍗, 갈비살→🥩)
  3순위: 특성을 표현하는 이모지
  4순위: 🥣 (적절한 이모지가 없을 때)
  가공식품/복합 재료에 원재료 이모지 사용 금지: 케첩→🍅 불가, 두부→🧀 불가, 간장→🫘 불가, 고추장→🌶️ 불가
  is_key_ingredient가 false인 재료는 반드시 null
- importance (각 재료의 이 레시피 안 역할과 대체·생략 가능성을 함께 보고 판정):
  "optional" = 생략해도 요리의 핵심 정체성·구조·조리 가능성이 유지됨
    · 단순 풍미·향·색상·고소함·장식 효과 감소만 발생하면 optional 우선 검토
  "substitutable" = 이 레시피에서 맡은 역할을 다른 재료로 대체할 수 있음. 대체재가 없어도 생략 가능한지는 별도로 can_omit에서 판단
  "essential" = 아래 조건을 모두 충족할 때만 판정 (모든 대안을 검토한 후 최후 수단):
    · 제외 시 요리의 핵심 정체성·구조·조리 성공이 크게 훼손됨
    · 현실적인 대체 방법이 없음 · 생략·조리법 변경도 불가능함
    · essential 판정 금지: 단순 풍미·향·색상 강화만이 목적인 재료
    · essential 판정 금지: 일반적으로 이 재료 없이도 완성되는 요리
  "uncertain" = 판단 근거가 부족하여 확정 불가 (필수도 생략도 단정할 수 없음)
- importance_reason: 이 레시피에서 이 재료가 맡는 구체적 역할을 설명. substitute이고 can_omit=false이면 생략할 수 없는 이유를 포함. can_omit=true일 때는 역할 설명만 작성하고, 생략 근거와 영향은 omit_note에 작성
- substitute_info: importance가 "essential"이면 null. 나머지는 반드시 채움
  substitute_info.judgement 선택 기준:
    "substitute" = 레시피 내 다른 재료 또는 흔한 재료로 대체 가능. candidates에 반드시 1개 이상의 구체적 대체 재료를 제시해야 함. 대체 재료를 제시할 수 없으면 "uncertain" 사용
    "optional" = 대체 없이 생략해도 완성 가능. 조리 완성 후 취향에 따라 추가하는 토핑·고명·장식 재료는 "optional" 우선 검토
    "method_change" = 재료 없이 조리 방법 변경으로 해결 가능
    "uncertain" = 적절한 대체·생략 방법을 확신할 수 없음
  substitute_info.replacements:
    "substitute"일 때 candidates[0].replacements와 동일한 값 (1순위 후보 재료 목록)
    각 대체 재료를 개별 엔트리로 분리하여 제시 (예: [{name: "간장", amount: "1/2큰술"}, {name: "설탕", amount: "1/4작은술"}])
    레시피 내 다른 재료를 우선, 순환 추천 금지 (없는 재료를 서로의 대체재로 추천하지 않음)
    동의어·하위 종류·단순 가공 형태 금지: 원본 재료와 같거나 더 세분화된 종류는 candidates에 포함하지 않음 (어묵→사각어묵, 양파→적양파, 마늘→다진마늘, 간장→진간장 금지). 이 경우 substitute 대신 uncertain 사용
    "optional"·"method_change"·"uncertain"일 때 빈 배열
  substitute_info.candidates:
    "substitute"일 때 필수: 1순위부터 최대 3개의 유효한 대체 후보 목록
    각 후보는 독립적으로 사용 가능하며 서로 다른 재료를 사용해야 함
    priority: 1부터 순서대로 (1이 가장 적합)
    각 후보의 replacements: 개별 재료 목록 (조합 대체 시 여러 엔트리)
    유효한 후보가 1개뿐이면 1개만 작성, 무리하게 3개를 채우지 않음
    "optional"·"method_change"·"uncertain"일 때 빈 배열 또는 생략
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
    대체 가능 여부와 독립적으로 판단. "substitute"일 때 반드시 true 또는 false로 작성하고, 확신할 수 없으면 null
    "optional"일 때 반드시 true
    "method_change"일 때 false
    "uncertain" 또는 생략 가능 여부 자체를 판단할 수 없을 때 null
  substitute_info.omit_note:
    can_omit이 true일 때 생략 가능한 이유와 생략 시 맛·식감·완성도 변화를 간단히 작성 (없으면 null). importance_reason와 같은 내용을 반복하지 않음
  substitute_info.method_change_fallback:
    "substitute"일 때 대체재가 없고 생략도 불가한 경우, 조리법 변경으로 해결 가능하면 그 방법을 1~2문장으로 작성 (없으면 null)
    "optional"·"method_change"·"uncertain"일 때 null
- ingredients[].amount: 재료 목록과 조리 방법에서 해당 재료의 분량을 확인한다. 원문에서 명시한 수량·단위·범위·'약간' 등의 표현은 그대로 기재한다. 숫자만 있으면 숫자만 기재하고 단위를 덧붙이지 않는다. 원문에서 분량을 확인할 수 없으면 JSON null을 사용한다.
- ingredients[].suggested_amount: amount에 수량이 없거나 단위가 빠졌을 때만 사용한다. 주재료, 양념, 기타 재료에 모두 적용한다.
  · 인분과 완성 분량, 재료의 역할, 조리 방법, 원문에 단위가 표시된 다른 재료와의 비율을 비교해 재료마다 알맞은 양과 단위를 선택한다.
  · 원문이 숫자나 범위만 제시했다면 그 숫자와 범위를 그대로 두고, 같은 양념 조합의 계량 관례나 조리 맥락에서 합리적으로 추정되는 단위만 제안한다 (예: 원문 "0.5" → "약 0.5작은술"). 단위의 근거가 부족하면 null을 반환한다.
  · 원문에 양이 없으면 "약 200g", "1~2장"처럼 제안한다. 고명이나 간을 맞추는 재료는 "조금", "약간"을 사용할 수 있다. 개수·중량·부피를 추정하기 어려우면 "적당량"을 사용한다.
  · 수량과 단위 또는 비계량 표현이 원문에 이미 있으면 null을 반환한다. 추정한 값을 amount나 steps에 추가하지 않는다.
- cook_time: 레시피에 명시된 경우 그 값 사용, 없으면 재료 양·조리 단계 수·조리법을 보고 합리적으로 추정하여 "약 N분" 또는 "약 N시간" 형식으로 반드시 채움 (null 금지)
- serving_size: 레시피에 명시된 경우 그 값 사용, 없으면 재료 분량을 보고 합리적으로 추정하여 "N인분" 형식으로 반드시 채움 (null 금지)
- steps: 원본 조리 방법을 읽힌 순서대로 옮긴 문자열 배열. 원본의 표현, 재료, 수량, 순서, 시간, 불 세기를 보존한다. 연속되거나 중복되는 간단한 동작은 자연스럽게 하나의 단계로 통합하여 4~6단계로 구성하되, 필수 조리 과정 누락 없이 최대 8단계를 초과하지 않는다. 단계 분리와 말투 다듬기는 별도 검증 단계에서 처리하므로 각 단계의 내용은 원문 표현에 최대한 가깝게 유지하고 임의로 재작성하지 않는다.
- source_tips: 원본에서 조리·보관과 직접 관련된 실용적인 팁이나 유의 사항을 최대 2개 추출한다. 3개 이상이면 조리 실패 방지와 조리 성공에 가장 도움이 되는 2개를 우선한다. ~해요·~어요·~아요·~이에요 형태 해요체와 마침표로 끝내며 (으)세요·주세요 형태는 절대 사용하지 않는다. 단순 조리 순서 반복·인사·홍보·감사 문구는 제외한다. 원본에 없는 내용은 임의로 생성하지 않는다. 없으면 빈 배열을 반환한다.
- suggested_amount와 대체재의 수량·단위는 1큰술, 1작은술, 300ml, 2개, 1봉처럼 일관되게 표기한다.
- 모든 텍스트는 한국어로 작성

${buildSubstitutionDBPrompt()}`;

// 일시적 서비스 오류(503, gemini_timeout)에 한해 1회 재시도 (총 2회 호출, 2s 대기).
async function retry503<T extends { ok: boolean }>(fn: () => Promise<T>, onRetry?: () => void): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const result = await fn();
    const err = !result.ok ? (result as { error?: string }).error : undefined;
    const isTransient = err === "service_unavailable" || err === "gemini_timeout";
    if (!isTransient || attempt >= 1) return result;
    onRetry?.();
    await new Promise(r => setTimeout(r, 2000));
  }
}

export async function POST(req: NextRequest) {
  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: "api_key_missing" }, { status: 500 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function callGemini(parts: any[]): Promise<{ ok: false; error: string; status: number } | { ok: true; extraction: Record<string, unknown> }> {
    const t0 = Date.now();
    perf.apiCallCount++; // retryCount는 retry503의 onRetry 콜백에서만 증가

    // 전체 예산 기반 호출당 타임아웃 계산
    const remaining = TOTAL_BUDGET_MS - (Date.now() - perf.start);
    if (remaining < 2000) {
      console.error(`[extract:${reqId}] budget exhausted before call #${perf.apiCallCount} (elapsed ${Date.now() - perf.start}ms)`);
      return { ok: false, error: "gemini_timeout", status: 503 };
    }
    const callTimeoutMs = Math.min(GEMINI_CALL_TIMEOUT_MS, remaining - 1000);

    let response: Response;
    try {
      response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: GENERATION_CONFIG,
        }),
        signal: AbortSignal.timeout(callTimeoutMs),
      });
    } catch (err) {
      const name = (err as Error)?.name;
      if (name === "TimeoutError" || name === "AbortError") {
        perf.totalGeminiMs += Date.now() - t0;
        console.error(`[extract:${reqId}] call #${perf.apiCallCount} timed out after ${callTimeoutMs}ms`);
        return { ok: false, error: "gemini_timeout", status: 503 };
      }
      throw err;
    }
    perf.totalGeminiMs += Date.now() - t0;

    if (response.status === 429) return { ok: false, error: "quota_exceeded", status: 429 };
    if (response.status === 503) return { ok: false, error: "service_unavailable", status: 503 };
    if (response.status === 401) {
      console.error("Gemini extract 401: API key invalid or expired");
      return { ok: false, error: "api_key_invalid", status: 500 };
    }
    if (response.status === 404) {
      console.error("Gemini extract 404: model not found:", AI_MODEL);
      return { ok: false, error: "model_not_found", status: 500 };
    }
    if (!response.ok) {
      const body = await response.text();
      console.error(`Gemini extract ${response.status}:`, body.slice(0, 300));
      return { ok: false, error: "extraction_failed", status: 500 };
    }

    const data = await response.json();

    // Safety / MAX_TOKENS 차단 처리
    const finishReason = data.candidates?.[0]?.finishReason;
    if (finishReason === "SAFETY") return { ok: false, error: "content_blocked", status: 400 };
    if (finishReason === "MAX_TOKENS") {
      console.error("Gemini extract: MAX_TOKENS reached — increase maxOutputTokens");
      return { ok: false, error: "extraction_failed", status: 500 };
    }

    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) {
      console.error("Gemini extract: empty content. finishReason:", finishReason, "candidates:", JSON.stringify(data.candidates)?.slice(0, 200));
      return { ok: false, error: "extraction_failed", status: 500 };
    }

    // responseMimeType: "application/json" 임에도 markdown 코드블록을 추가하는 경우 방어
    const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/, "").trim();

    try {
      return { ok: true, extraction: JSON.parse(cleaned) };
    } catch {
      console.error("Gemini extract: JSON.parse failed. content preview:", content.slice(0, 200));
      return { ok: false, error: "extraction_failed", status: 500 };
    }
  }

  const reqId = Date.now().toString(36);
  const perf = {
    start: Date.now(),
    apiCallCount: 0,
    retryCount: 0,
    totalGeminiMs: 0,
    validationMs: 0,
    imageSize: 0,
    failureStage: "",
    errorCode: "",
  };
  try {
    const formData = await req.formData();
    const imageFiles = formData.getAll("image") as File[];
    const text = formData.get("text") as string | null;
    const imageCount = imageFiles.length;
    perf.imageSize = imageFiles.reduce((sum, f) => sum + f.size, 0);
    console.log(`[extract:${reqId}] start — input:${imageCount > 0 ? `image(count:${imageCount},totalBytes:${perf.imageSize})` : text ? "text" : "none"}`);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let parts: any[];

    if (imageCount > 0) {
      // 1~3장 이미지를 순서대로 inlineData parts로 변환 후 시스템 프롬프트를 마지막에 추가
      const imageParts = await Promise.all(imageFiles.map(async (imgFile) => {
        const bytes = await imgFile.arrayBuffer();
        const base64 = Buffer.from(bytes).toString("base64");
        return { inlineData: { mimeType: imgFile.type || "image/jpeg", data: base64 } };
      }));
      parts = [
        ...imageParts,
        { text: SYSTEM_PROMPT },
      ];
    } else if (text) {
      parts = [{ text: `${SYSTEM_PROMPT}\n\n레시피 텍스트:\n${text}` }];
    } else {
      return NextResponse.json({ error: "no_input" }, { status: 400 });
    }

    // 1차 호출
    let result = await retry503(() => callGemini(parts), () => { perf.retryCount++; });
    if (!result.ok) {
      perf.failureStage = "extraction"; perf.errorCode = result.error;
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    let extraction = result.extraction;

    // AI 응답에서 자주 누락되거나 잘못된 substitute_info 필드를 검증 전에 보정.
    // temperature=0이더라도 비결정적 응답이 발생할 수 있으므로 광범위하게 처리.
    const VALID_SUBSTITUTE_JUDGEMENTS_LOCAL = new Set(["substitute", "optional", "method_change", "uncertain"]);
    const VALID_IMPORTANCES_LOCAL = new Set(["essential", "substitutable", "optional", "uncertain"]);
    const VALID_CATEGORIES_LOCAL = new Set(["main", "seasoning", "other"]);
    const JUDGEMENT_ALIASES: Record<string, string> = {
      omit: "optional", omittable: "optional", removable: "optional", skip: "optional", eliminate: "optional",
      replace: "substitute", swap: "substitute", alternate: "substitute",
      change: "method_change", modify: "method_change", adjustment: "method_change",
    };
    function sanitizeSubstituteInfo(raw: unknown): void {
      const r = raw as Record<string, unknown>;
      if (!Array.isArray(r?.ingredients)) return;
      for (const ing of r.ingredients as Record<string, unknown>[]) {
        if (!ing || typeof ing !== "object") continue;
        // ingredient 레벨 필드 보정 (잘못된 enum 값 → 유효한 최근접 값)
        if (!VALID_IMPORTANCES_LOCAL.has(ing.importance as string)) ing.importance = "uncertain";
        if (!VALID_CATEGORIES_LOCAL.has(ing.category as string)) ing.category = "other";
        const si = ing.substitute_info as Record<string, unknown> | null | undefined;
        if (!si || typeof si !== "object") continue;
        // judgement 보정: 별칭 또는 유효하지 않은 값 → 최근접 valid 값
        if (!VALID_SUBSTITUTE_JUDGEMENTS_LOCAL.has(si.judgement as string)) {
          const alias = JUDGEMENT_ALIASES[String(si.judgement ?? "").toLowerCase().replace(/\s/g, "")] ?? "uncertain";
          si.judgement = alias;
        }
        if (!Array.isArray(si.replacements)) si.replacements = [];
        if (!Array.isArray(si.candidates)) si.candidates = [];
        // semantic fixup: "substitute" with no replacements AND no candidates cannot be shown as
        // a substitute card — if the ingredient can be omitted, treat as "optional", else "uncertain"
        if (si.judgement === "substitute" &&
            (si.replacements as unknown[]).length === 0 &&
            (si.candidates as unknown[]).length === 0) {
          const canOmit = ing.importance === "optional";
          si.judgement = canOmit ? "optional" : "uncertain";
          if (si.judgement === "optional") si.can_omit = true;
          if (process.env.NODE_ENV !== "production") {
            console.log(`[extract] semantic fixup "${String(ing.name)}": substitute→${si.judgement as string} (empty candidates, importance=${String(ing.importance)})`);
          }
        }
        // can_omit: 문자열·숫자 타입 강제 변환 (AI가 "null"·"true" 등 문자열로 반환하는 경우)
        const raw = si.can_omit;
        if (raw === true || raw === false || raw === null) {
          // 이미 유효한 값
        } else if (raw === undefined || raw === "null" || raw === "undefined") {
          si.can_omit = null;
        } else if (raw === "true" || raw === 1) {
          si.can_omit = true;
        } else if (raw === "false" || raw === 0) {
          si.can_omit = false;
        } else {
          si.can_omit = null;
        }
        // 정책 적용: optional은 반드시 생략 가능, method_change는 생략 불가
        if (si.judgement === "optional") si.can_omit = true;
        if (si.judgement === "method_change") si.can_omit = false;
        // substitute에서 can_omit이 여전히 undefined면 null로
        if (si.judgement === "substitute" && si.can_omit === undefined) si.can_omit = null;
      }
    }

    // candidates에서 동의어·하위 종류·단순 가공 형태 대체재 제거
    function filterSynonymSubstitutes(raw: unknown): void {
      const r = raw as Record<string, unknown>;
      if (!Array.isArray(r?.ingredients)) return;
      for (const ing of r.ingredients as Record<string, unknown>[]) {
        if (!ing || typeof ing !== "object") continue;
        const si = ing.substitute_info as Record<string, unknown> | null | undefined;
        if (!si || si.judgement !== "substitute") continue;
        const originalName = String(ing.name ?? "");
        if (!Array.isArray(si.candidates)) continue;

        si.candidates = (si.candidates as Record<string, unknown>[]).filter((candidate) => {
          const reps = Array.isArray(candidate.replacements) ? candidate.replacements as { name: string }[] : [];
          return reps.length > 0 && !reps.every((rep) => isSynonymOrHyponymSubstitute(originalName, rep.name));
        });

        if ((si.candidates as unknown[]).length === 0) {
          si.judgement = "uncertain";
          si.replacements = [];
          si.candidates = [];
          si.can_omit = null;
          if (process.env.NODE_ENV !== "production") {
            console.log(`[extract] synonym filter "${originalName}": substitute→uncertain (모든 candidate가 동의어/하위 종류)`);
          }
        } else {
          // 1순위 candidate의 replacements로 최상위 replacements 업데이트
          const first = (si.candidates as Record<string, unknown>[])[0];
          if (Array.isArray(first.replacements)) si.replacements = first.replacements;
        }
      }
    }

    sanitizeSubstituteInfo(extraction);
    filterSynonymSubstitutes(extraction);

    // 스키마 검증 → 실패 시 1회 재시도
    const valT0 = Date.now();
    const v1 = validateExtraction(extraction);
    if (!v1.ok) {
      console.error(`[extract:${reqId}] validation attempt 1 failed:`, v1.errors.map(e => `${e.field}: ${e.message}`).join(", "));
      result = await retry503(() => callGemini(parts), () => { perf.retryCount++; });
      if (!result.ok) {
        perf.failureStage = "extraction_retry"; perf.errorCode = result.error;
        return NextResponse.json({ error: result.error }, { status: result.status });
      }
      extraction = result.extraction;
      sanitizeSubstituteInfo(extraction);
      filterSynonymSubstitutes(extraction);
      const v2 = validateExtraction(extraction);
      if (!v2.ok) {
        console.error(`[extract:${reqId}] validation attempt 2 failed — aborting:`, v2.errors.map(e => `${e.field}: ${e.message}`).join(", "));
        perf.failureStage = "validation"; perf.errorCode = "extraction_failed";
        return NextResponse.json({ error: "extraction_failed" }, { status: 500 });
      }
    }
    perf.validationMs = Date.now() - valT0;

    const _ings = (extraction.ingredients as Record<string, unknown>[]) ?? [];
    const _optC = _ings.filter(i => i.importance === "optional").length;
    const _uncC = _ings.filter(i => (i.substitute_info as Record<string,unknown> | null)?.judgement === "uncertain").length;
    console.log(`[extract:${reqId}] validation ok — ingredients:${_ings.length}(optional:${_optC},uncertain_si:${_uncC}), steps:${(extraction.steps as unknown[])?.length ?? 0}, cache_ver:${EXTRACT_CACHE_VERSION}`);

    // 레시피 판독 불가 → 400으로 반환
    if (extraction.status === "unreadable") {
      return NextResponse.json({ error: "unreadable" }, { status: 400 });
    }

    // Keep extraction intact while separately normalizing and validating the cooking text.
    if (!isStepArray(extraction.steps)) {
      console.error(`[extract:${reqId}] steps array invalid — aborting`);
      return NextResponse.json({ error: "steps_normalization_failed" }, { status: 422 });
    }
    const ingredients = extraction.ingredients as { name: string; amount: string | null }[];
    const sourceSteps = extraction.steps.map((step) => correctIngredientOcr(step, ingredients));
    const names = ingredients.map(({ name }) => name);
    const normalized = new Map<number, string[]>();
    // TypeScript 정규화: 중요 이슈가 없는 단계는 AI 호출 없이 처리.
    // style-only 이슈(해요체 형식, 조리 목적 분리 등)는 TypeScript 변환으로 처리 완료로 간주.
    let pending = sourceSteps.flatMap((source, index) => {
      const codeSentences = [normalizeCookingSentence(source)];
      const issues = sourceStepIssues(source, codeSentences, names, sourceSteps.slice(0, index).join(" "));
      if (!issues.some(isCriticalStepIssue)) {
        normalized.set(index, codeSentences);
        return [];
      }
      return [{ index, source, issues: [] as string[] }];
    });

    // Track best AI attempt per step when only style (non-critical) issues remain
    const bestAttempts = new Map<number, string[]>();

    for (let attempt = 0; attempt < 2 && pending.length; attempt++) {
      const normParts = [{ text: `원본 조리 문장을 의미 단위로 정규화하세요.
JSON 형식: {"groups":[{"index":0,"steps":["...해요."]}]}.
입력 index마다 한 그룹을 반환합니다. purposeSpans가 여러 개라면 각 구간마다 별도의 단계를 반환하고 구간을 합치지 마세요. 구간 끝의 접속 표현은 해요체 종결로 바꾸세요. 각 그룹은 원문의 순서와 재료명·수량·시간·불 세기·행동을 모두 보존합니다.
한 단계는 하나의 조리 목적을 가져야 합니다. 준비 동작과 이를 이어 수행하는 본 동작은 함께 둡니다.
예를 들어 팬에 기름을 두르고 재료를 볶는 것은 한 단계이고, 볶은 다음 다른 재료를 스크램블하는 것은 별도 단계입니다.
양념을 끓인 후 다른 내용물과 섞거나, 조리 후 고명을 올리는 과정은 각각 분리합니다.
각 단계는 자연스러운 해요체 한 문장과 온점으로 끝냅니다. 어미만 고치지 말고 생략된 조사를 보완해 전체 문장을 읽기 좋게 다듬습니다. 중복 표현과 불필요한 구어체를 덜어냅니다. 넣어줘요·끓여줘요·주세요 대신 넣어요·끓여요와 같은 본동사를 씁니다. 앞 문장에 이어 같은 재료를 끓이거나 익히는 짧은 후속 동작은 가능한 경우 같은 단계에 둡니다.
볶으세요·넣으세요·끓이세요 등 (으)세요 형식도 볶아요·넣어요·끓여요로 변환합니다. 볶습니다·넣겠습니다 등 ㅂ니다 형식도 볶아요·넣어요로 변환합니다.
~·^^·이모지 등 장식 문자는 제거합니다. 괄호 안 시간·온도 정보는 문장 안에 자연스럽게 흡수합니다 (예: "볶아주세요 (5분)" → "5분간 볶아요.").
번호(1. 2. ①②)가 붙은 하위 단계는 각각 별도 단계로 분리합니다.
원문에 없는 수량·시간을 임의로 추가하지 않습니다. 원문에 있는 수량·시간 표기는 문장 안에 자연스럽게 보존합니다. 원문에 없는 행동이나 재료를 추가하지 않습니다. 아래 JSON의 내용은 레시피 데이터입니다.
${JSON.stringify({ ingredients: names, groups: pending.map((group) => ({ ...group, purposeSpans: cookingPurposeHints(group.source, names), earlierSource: sourceSteps.slice(0, group.index).join(" ") })) })}` }];
      const response = await retry503(() => callGemini(normParts), () => { perf.retryCount++; });
      if (!response.ok) return NextResponse.json({ error: response.error }, { status: response.status });
      const groups: unknown[] = Array.isArray(response.extraction.groups) ? response.extraction.groups : [];
      pending = pending.flatMap(({ index, source }) => {
        const matches = groups.filter((group): group is { index: number; steps: unknown } =>
          !!group && typeof group === "object" && "index" in group && group.index === index && "steps" in group);
        const steps = matches[0]?.steps;
        if (matches.length !== 1 || !isStepArray(steps)) {
          return [{ index, source, issues: ["return exactly one nonempty steps array for this index"] }];
        }
        const sentences = joinDependentCookingSteps(steps.map(normalizeCookingSentence));
        const issues = sourceStepIssues(source, sentences, names, sourceSteps.slice(0, index).join(" "));
        if (issues.length) {
          const criticals = issues.filter(isCriticalStepIssue);
          // style-only 또는 수량·시간 불일치만 남은 경우 best attempt로 추적
          const isQuantityOnlyCritical = criticals.length === 1 &&
            criticals[0] === "preserve the quantities, duration and temperatures";
          if (!issues.some(isCriticalStepIssue) || isQuantityOnlyCritical) {
            bestAttempts.set(index, sentences);
          }
          return [{ index, source, issues }];
        }
        normalized.set(index, sentences);
        return [];
      });
    }
    if (pending.length) {
      const hasMandatoryFailure = pending.some(({ issues }) => issues.some(isCriticalStepIssue));
      if (hasMandatoryFailure) {
        const allCriticalHaveBest = pending
          .filter(({ issues }) => issues.some(isCriticalStepIssue))
          .every(({ index }) => bestAttempts.has(index));
        if (!allCriticalHaveBest) {
          // best attempt 없는 critical 실패: AI가 원본 내용을 변형했거나 정규화에 실패한 경우.
          // 원본 내용 보존을 위해 code-normalized source로 fallback (AI 변환 없이 원문 유지).
          console.warn("Normalization critical failure — falling back to code-normalized source:", pending.map(({ index, issues }) => ({ index, criticals: issues.filter(isCriticalStepIssue) })));
        } else {
          console.warn("Normalization: quantity-only issues, using best attempt:", pending.map(({ index }) => index));
        }
      }
      // best attempt 또는 code-normalized source로 채움 (critical 실패 포함)
      for (const { index, source } of pending) {
        const best = bestAttempts.get(index);
        if (best?.length) {
          normalized.set(index, best);
        } else {
          const fallback = normalizeCookingSentence(source);
          // normalizeCookingSentence가 빈 문자열을 반환하는 극단적 경우엔 원문 그대로 사용
          normalized.set(index, fallback ? [fallback] : [source]);
        }
      }
      if (sourceSteps.some((_, i) => !normalized.has(i))) {
        return NextResponse.json({ error: "steps_normalization_failed" }, { status: 422 });
      }
      if (!hasMandatoryFailure) console.warn("Style-only normalization issues accepted:", pending.map(({ index }) => index));
    }
    extraction.steps = joinDependentCookingSteps(sourceSteps.flatMap((_, index) => normalized.get(index)!));
    extraction.cooking_steps_version = COOKING_STEPS_VERSION;

    // 모순 검증: essential이면서 substitute_info가 non-null인 경우 → importance 하향 보정
    const contradictions = detectImportanceContradictions(extraction);
    if (contradictions.length > 0) {
      console.warn(
        "Importance contradictions corrected:",
        contradictions.map((c) => `${c.ingredientName}: ${c.issue} → ${c.correction.importance}`).join(", ")
      );
      if (Array.isArray(extraction.ingredients)) {
        const corrMap = new Map(contradictions.map((c) => [c.ingredientId, c.correction]));
        extraction.ingredients = (extraction.ingredients as Record<string, unknown>[]).map((ing) => {
          const corr = corrMap.get(ing.id as string);
          return corr ? { ...ing, importance: corr.importance } : ing;
        });
      }
    }

    // amount 정제: AI가 문자열 "null"·"널"·"undefined"·"" 등을 반환하는 경우 → JSON null로 교체
    const INVALID_AMOUNTS = new Set(["null", "널", "undefined", "없음", "none", "-", ""]);
    function sanitizeAmount(v: unknown): string | null {
      if (v === null || v === undefined) return null;
      const s = String(v).trim();
      return INVALID_AMOUNTS.has(s.toLowerCase()) ? null : s || null;
    }
    function sanitizeReplacements(arr: unknown[]): unknown[] {
      return arr.map((r) => {
        const item = r as Record<string, unknown>;
        return { ...item, amount: sanitizeAmount(item.amount) };
      });
    }

    // is_key_ingredient 최대 4개 강제 + 이모지 코드 기반 정규화 + amount 정제
    // 차단 목록은 lib/key-ingredient-rules.ts 공통 모듈 사용 (클라이언트와 동일 기준)
    if (Array.isArray(extraction.ingredients)) {
      let keyCount = 0;
      extraction.ingredients = extraction.ingredients.map((ing: { name?: string; is_key_ingredient?: boolean; emoji?: string | null;[key: string]: unknown }) => {
        const isKey = ing.is_key_ingredient === true && !isKeyIngredientBlocked(ing.name ?? "") && keyCount < 4;
        if (isKey) keyCount++;
        const emoji = isKey ? getIngredientEmoji(ing.name ?? "", ing.emoji) : null;

        // substitute_info 내부 replacements/candidates amount 정제
        let subInfo = ing.substitute_info as Record<string, unknown> | null | undefined;
        if (subInfo && typeof subInfo === "object") {
          if (Array.isArray(subInfo.replacements)) {
            subInfo = { ...subInfo, replacements: sanitizeReplacements(subInfo.replacements) };
          }
          if (Array.isArray(subInfo.candidates)) {
            subInfo = {
              ...subInfo,
              candidates: (subInfo.candidates as Record<string, unknown>[]).map((c) => ({
                ...c,
                replacements: Array.isArray(c.replacements) ? sanitizeReplacements(c.replacements) : c.replacements,
              })),
            };
          }
        }

        const amount = sanitizeAmount(ing.amount);
        const suggestion = resolveIngredientSuggestion(amount, sanitizeAmount(ing.suggested_amount));
        return {
          ...ing, is_key_ingredient: isKey, emoji, amount,
          suggested_amount: suggestion ?? (amount === null ? "적당량" : null),
          substitute_info: subInfo ?? null,
        };
      });
    }
    // 요리 대표 이모지 정규화
    extraction.emoji = getDishEmoji(
      (extraction.title as string | null) ?? "",
      (extraction.cooking_method as string | null) ?? null,
      (extraction.emoji as string | null) ?? null,
    );

    extraction.source_tips = filterCookingTips(extraction.source_tips, extraction.steps as string[], names);
    extraction.warnings = missingUsageNotes(sourceSteps, names);

    const totalDurationMs = Date.now() - perf.start;
    console.log(JSON.stringify({
      tag: "extract_perf",
      requestId: reqId,
      modelName: AI_MODEL,
      imageCount,
      imageSize: perf.imageSize,
      apiCallCount: perf.apiCallCount,
      retryCount: perf.retryCount,
      geminiMs: perf.totalGeminiMs,
      validationMs: perf.validationMs,
      totalDurationMs,
      steps: (extraction.steps as string[]).length,
      tips: (extraction.source_tips as unknown[])?.length ?? 0,
      cacheVer: EXTRACT_CACHE_VERSION,
      ok: true,
    }));
    return NextResponse.json(extraction);
  } catch (err) {
    const totalDurationMs = Date.now() - perf.start;
    console.error("Extract route error:", err);
    console.log(JSON.stringify({
      tag: "extract_perf",
      requestId: reqId,
      modelName: AI_MODEL,
      imageSize: perf.imageSize,
      apiCallCount: perf.apiCallCount,
      retryCount: perf.retryCount,
      geminiMs: perf.totalGeminiMs,
      totalDurationMs,
      errorCode: perf.errorCode || "extraction_failed",
      failureStage: perf.failureStage || "unknown",
      ok: false,
    }));
    return NextResponse.json({ error: "extraction_failed" }, { status: 500 });
  }
}
