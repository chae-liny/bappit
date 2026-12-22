import { COOKING_STEPS_VERSION, correctIngredientOcr, filterCookingTips, isCriticalStepIssue, isStepArray, joinDependentCookingSteps, missingUsageNotes, stepStyleIssues, validateStepPatches, type StepPatch } from "@/lib/cooking-steps";
import { NextRequest, NextResponse } from "next/server";
import { getIngredientEmoji } from "@/lib/emoji-map";
import { Ingredient, FinalIngredient, ReplacementStatus } from "@/lib/types";
import { AI_MODEL, GEMINI_BASE_URL, GENERATION_CONFIG } from "@/lib/ai-config";
import { validateVerdictDelta, validateVerdictChangesSemantics, isSynonymOrHyponymSubstitute } from "@/lib/extract-validator";
import { isReplacementAvailable, resolveSubstituteStatus } from "@/lib/ingredient-resolution";

export const maxDuration = 60;

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = `${GEMINI_BASE_URL}/${AI_MODEL}:generateContent`;

const SYSTEM_PROMPT = `당신은 한국어 레시피 맞춤화 전문가입니다.

다음 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
{
  "changes": [
    {
      "ingredient_id": string,
      "judgement": "essential" | "substitute" | "optional" | "uncertain" | "method_change",
      "replacements": [{"name": string, "amount": string | null}],
      "reason": string,
      "difference": string | null,
      "cookingTip": string | null,
      "tool": {"name": string} | null
    }
  ],
  "affected_steps": [
    {
      "step_index": number,
      "new_text": string
    }
  ],
  "merged_base_ids": [
    {
      "base_ingredient_id": string,
      "new_amount": string | null,
      "absorbed_substitute_name": string
    }
  ]
}

절대 규칙:
- "확정된 처리 방법"이 명시된 없는 재료는 반드시 그 방법을 따른다. 임의로 다른 재료를 추가하거나 추천하지 않는다.
- changes에는 없는 재료 목록에 있는 재료만 포함한다.
- 없는 재료를 다른 없는 재료의 대체재로 추천하지 않는다.
- 없는 재료의 동의어·하위 종류·단순 가공 형태를 대체재로 추천하지 않는다 (어묵→사각어묵, 양파→적양파, 간장→진간장 금지).

reason·difference·cookingTip 작성 규칙:
- reason: 판정 이유 10~40자, 해요체 종결 (~해요, ~이에요). 역할 설명이 아닌 판정 근거 중심
- difference (substitute만): 대체 시 맛·식감·색상의 유의미한 변화. 60자 이하, 해요체. 변화가 없거나 미미하면 null
- cookingTip (substitute·method_change만): 대체재 사용 방법 또는 조리법 변경 방법. 60자 이하, 해요체. 없으면 null
- optional·uncertain·essential 판정일 때 difference와 cookingTip은 반드시 null
- 재료명·수량을 불필요하게 반복하지 않음. "더욱 풍부한" 등 추상적 수식어 금지
- "~해요"로 종결. "~주세요", "~합니다", "~하세요" 금지

판정 기준 (확정 처리 방법이 없는 재료에만 적용):
- "essential": 이 재료 없이는 완성 불가 → replacements 빈 배열
- "substitute": 대체 가능 → 구체적 한국어 대체재 이름과 분량 제시
- "optional": 생략 가능 → replacements 빈 배열
- "method_change": 도구/조리법 변경으로 해결 → reason에 변경 방법, tool에 도구 명시
- "uncertain": 판단 불가 → replacements 빈 배열

affected_steps 규칙:
- 없는 재료를 직접 언급하는 조리 단계만 포함한다 (0-based 인덱스 사용)
- 나머지 단계는 절대 포함하지 않는다 — 원본 텍스트 그대로 유지
- 단계 텍스트 말투: 해요체 사용 (볶아요, 넣어요, 섞어요, 끓여요). 문장 끝에 온점 적용
- '~합니다', '~해 주세요', '~한다', '~하기' 금지
- 조사를 자연스럽게 보완하고 군더더기를 줄인다. 넣어줘요·끓여줘요 대신 넣어요·끓여요로 쓴다. 동일한 조리 목적의 동작을 따로 떼지 않는다.
- 여러 재료가 하나의 단계에 있을 때: 없는/대체하는 재료만 수정하고 나머지 행동과 재료는 반드시 유지
  예: "굴소스 1T와 케첩 1T를 넣어요." → 굴소스 생략 시 → new_text: "케첩 1T를 넣어요."
  예: "피자치즈를 뿌리고 한 번 더 볶아요." → 피자치즈 생략 시 → new_text: "한 번 더 볶아요."
  예: "굴소스 1T와 케첩 1T를 넣어요." → 굴소스를 간장 1T+설탕 1/2T로 대체 시 → new_text: "간장 1T, 설탕 1/2T와 케첩 1T를 넣어요."
- 단계에 없는 재료의 행동만 있고 다른 행동이 전혀 없는 경우: new_text를 빈 문자열 ""로 지정 (서버에서 해당 단계 삭제)
  예: "파슬리를 뿌려요." → 파슬리 생략 시 → new_text: ""
- 변경과 무관한 재료의 조리 행동을 임의로 삭제하지 않음

merged_base_ids 규칙:
- 대체재 이름이 현재 보유 재료 이름과 정확히 같을 때만 사용한다. 단계에는 해당 시점에 넣는 분량을 유지한다.
- base_ingredient_id: 기존 보유 재료의 ID
- new_amount: 원본과 대체재 수량에 같은 단위가 명시된 경우에만 합산한다. 단위가 없거나 다르면 통합 항목을 반환하지 않는다.
- absorbed_substitute_name: 통합되어 별도로 추가되지 않을 대체재의 정확한 이름
- 해당 없으면 반드시 빈 배열 []

모든 텍스트는 한국어로 작성`;

type ConfirmedAction =
  | { type: "substitute"; replacements: { name: string; amount: string | null }[] }
  | { type: "omit" }
  | { type: "method_change" }
  | { type: "undecided" };

function parseMergeAmount(amount: string | null | undefined) {
  if (typeof amount !== "string") return null;
  const match = amount.trim().match(/^(?:(\d+)\s+(?=\d+\/))?(\d+(?:\.\d+)?)(?:\/(\d+))?\s*(큰술|작은술|T|t|스푼|컵|ml|L|g|kg|개|쪽|장|마리|봉|모|알|줌)$/);
  if (!match || (match[3] && Number(match[3]) === 0)) return null;
  const unit = match[4] === "T" ? "큰술" : match[4] === "t" ? "작은술" : match[4];
  const value = Number(match[1] ?? 0) + Number(match[2]) / Number(match[3] ?? 1);
  return Number.isFinite(value) ? { unit, value } : null;
}

function buildFinalIngredients(
  baseIngredients: Ingredient[],
  excludedIds: string[],
  confirmedActions: Map<string, ConfirmedAction>,
  mergedBaseIds: { base_ingredient_id: string; new_amount: string | null; absorbed_substitute_name: string }[]
): FinalIngredient[] {
  const mergeMap = new Map(mergedBaseIds.map((m) => [m.base_ingredient_id, m.new_amount]));
  const absorbedNames = new Set(mergedBaseIds.map((m) => m.absorbed_substitute_name));
  const result: FinalIngredient[] = [];

  for (const ing of baseIngredients) {
    if (!excludedIds.includes(ing.id)) {
      const newAmount = mergeMap.has(ing.id) ? (mergeMap.get(ing.id) ?? null) : ing.amount;
      result.push({
        name: ing.name,
        amount: newAmount,
        suggested_amount: mergeMap.has(ing.id) ? null : (ing.suggested_amount ?? null),
        category: ing.category,
        emoji: ing.emoji ?? null,
        is_key_ingredient: ing.is_key_ingredient ?? false,
      });
    } else {
      const action = confirmedActions.get(ing.id);
      if (action?.type === "substitute") {
        for (const rep of action.replacements) {
          if (!absorbedNames.has(rep.name)) {
            result.push({
              name: rep.name,
              amount: rep.amount ?? null,
              category: ing.category,
              emoji: ing.is_key_ingredient ? getIngredientEmoji(rep.name, null) : null,
              is_key_ingredient: ing.is_key_ingredient ?? false,
            });
          }
        }
      }
      // omit / method_change / undecided → exclude from final list
    }
  }

  return result;
}

async function retry503<T extends { ok: boolean }>(fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const result = await fn();
    const isServiceUnavailable = !result.ok && (result as { error?: string }).error === "service_unavailable";
    if (!isServiceUnavailable || attempt >= 2) return result;
    await new Promise(r => setTimeout(r, 1000 * (1 << attempt)));
  }
}

export async function POST(req: NextRequest) {
  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: "api_key_missing" }, { status: 500 });
  }

  try {
    const body = await req.json();
    const {
      excludedIds = [],
      ingredients = [],
      steps: sourceSteps = [],
      title = "",
      sourceTips = [],
      replacementStatus = {},
    }: {
      excludedIds: string[];
      ingredients: Ingredient[];
      steps: string[];
      title: string;
      sourceTips: string[];
      replacementStatus: Record<string, ReplacementStatus>;
    } = body;

    if (body.cooking_steps_version !== COOKING_STEPS_VERSION ||
        !isStepArray(sourceSteps) || stepStyleIssues(sourceSteps).some(isCriticalStepIssue)) {
      return NextResponse.json({ error: "steps_require_reanalysis" }, { status: 422 });
    }
    const steps = sourceSteps.map((step) => correctIngredientOcr(step, ingredients));

    if (excludedIds.length === 0) {
      return NextResponse.json({ error: "no_excluded_ingredients" }, { status: 400 });
    }

    const excludedIngredients = ingredients.filter((i) => excludedIds.includes(i.id));
    const keptIngredients = ingredients.filter((i) => !excludedIds.includes(i.id));

    const confirmedActions = new Map<string, ConfirmedAction>();

    for (const ing of excludedIngredients) {
      const si = ing.substitute_info;
      if (!si) {
        confirmedActions.set(ing.id, ing.importance === "optional"
          ? { type: "omit" }
          : { type: "undecided" });
        continue;
      }

      if (si.judgement === "substitute") {
        const userStatus = replacementStatus[ing.id];
        const candidates = si.candidates?.length ? si.candidates : [{ replacements: si.replacements }];
        const active = candidates.find(({ replacements }) =>
          isReplacementAvailable(replacements, excludedIngredients, ing.id));
        const resolution = resolveSubstituteStatus(userStatus, si.can_omit);
        if (resolution === "substitute" && active) {
          confirmedActions.set(ing.id, { type: "substitute", replacements: active.replacements });
        } else if (resolution === "omit") {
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

    if ([...confirmedActions.values()].some((action) => action.type === "undecided")) {
      return NextResponse.json({ error: "ingredient_resolution_failed" }, { status: 422 });
    }

    const excludedContext = excludedIngredients.map((i) => {
      const action = confirmedActions.get(i.id);
      let actionDesc = "";
      if (action?.type === "substitute") {
        const repsStr = action.replacements
          .map((r) => `${r.name}${r.amount ? ` ${r.amount}` : ""}`)
          .join(" + ");
        actionDesc = `\n  → 확정된 처리 방법: ${repsStr}로 대체 (사용자 보유 확인 완료)`;
      } else if (action?.type === "omit") {
        actionDesc = `\n  → 확정된 처리 방법: 생략`;
      } else if (action?.type === "method_change") {
        actionDesc = `\n  → 확정된 처리 방법: 조리법 변경. ${i.substitute_info?.method_change_fallback ?? i.substitute_info?.guidance ?? ""}`;
      } else {
        actionDesc = `\n  → 확정된 처리 방법 없음 — 위 판정 기준에 따라 판단`;
      }
      return `[${i.id}] ${i.name} | 중요도: ${i.importance ?? "unknown"} | ${i.importance_reason ?? ""}${actionDesc}`;
    }).join("\n\n");

    const recipeContext = `레시피: ${title}

전체 재료 목록 (ID | 이름 | 수량 | 분류 | 중요도):
${ingredients.map((i) => `[${i.id}] ${i.name} | ${i.amount ?? "(수량 없음)"} | ${i.category} | ${i.importance ?? "unknown"}`).join("\n")}

현재 보유 재료:
${keptIngredients.map((i) => `[${i.id}] ${i.name}${i.amount ? ` ${i.amount}` : ""}`).join("\n")}

없는 재료 및 확정된 처리 방법:
${excludedContext}

원본 조리 순서 (인덱스 0부터 시작):
${steps.map((s, i) => `[${i}] ${s}`).join("\n")}

원본 레시피 팁:
${sourceTips.length > 0 ? sourceTips.map((t, i) => `${i + 1}. ${t}`).join("\n") : "(없음)"}`;

    async function callGeminiVerdict(repair?: string): Promise<{ ok: false; error: string; status: number } | { ok: true; delta: Record<string, unknown> }> {
      const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${SYSTEM_PROMPT}\n\n${recipeContext}${repair ? `\n\n${repair}` : ""}` }] }],
          generationConfig: GENERATION_CONFIG,
        }),
      });

      if (response.status === 429) return { ok: false, error: "quota_exceeded", status: 429 };
      if (response.status === 503) return { ok: false, error: "service_unavailable", status: 503 };
      if (response.status === 404) {
        console.error("Gemini verdict 404: model not found:", AI_MODEL);
        return { ok: false, error: "model_not_found", status: 500 };
      }
      if (!response.ok) {
        const errBody = await response.text();
        console.error(`Gemini verdict ${response.status}:`, errBody.slice(0, 200));
        return { ok: false, error: "verdict_failed", status: 500 };
      }

      const data = await response.json();
      const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!content) return { ok: false, error: "verdict_failed", status: 500 };

      try {
        return { ok: true, delta: JSON.parse(content) };
      } catch {
        return { ok: false, error: "verdict_failed", status: 500 };
      }
    }

    let callResult = await retry503(() => callGeminiVerdict());
    if (!callResult.ok) {
      return NextResponse.json({ error: callResult.error }, { status: callResult.status });
    }

    let delta = callResult.delta;

    const v1 = validateVerdictDelta(delta);
    if (!v1.ok) {
      console.error("Verdict delta validation failed (attempt 1), retrying:", v1.errors.map((e) => `${e.field}: ${e.message}`).join(", "));
      callResult = await retry503(() => callGeminiVerdict());
      if (!callResult.ok) {
        return NextResponse.json({ error: callResult.error }, { status: callResult.status });
      }
      delta = callResult.delta;
      const v2 = validateVerdictDelta(delta);
      if (!v2.ok) {
        console.error("Verdict delta validation failed (attempt 2), aborting:", v2.errors.map((e) => `${e.field}: ${e.message}`).join(", "));
        return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
      }
    }

    const changes = (delta.changes as {
      ingredient_id: string;
      judgement: string;
      replacements: { name: string; amount: string | null }[];
      reason: string;
      difference: string | null;
      cookingTip: string | null;
      taste_note?: string | null;
      tool: { name: string } | null;
    }[]) ?? [];

    // 의미 검증: 없는 재료 목록 외 재료 포함 여부, 순환 대체 여부
    const semanticErrors = validateVerdictChangesSemantics(changes, excludedIngredients);
    if (semanticErrors.length > 0) {
      const circularErrors = semanticErrors.filter((e) => e.type === "circular_substitute");
      const unknownErrors = semanticErrors.filter((e) => e.type === "unknown_ingredient");
      console.warn("Verdict semantic errors:", semanticErrors.map((e) => `${e.field}: ${e.message}`).join(", "));
      if (unknownErrors.length > 0) {
        // 없는 재료 목록 외 재료: 해당 change를 제거
        const unknownIds = new Set(unknownErrors.map((e) => e.field.split(".")[1]));
        for (let i = changes.length - 1; i >= 0; i--) {
          if (unknownIds.has(changes[i].ingredient_id)) changes.splice(i, 1);
        }
      }
      if (circularErrors.length > 0) {
        // 순환 대체: 문제된 대체재를 replacements에서 제거
        const circularFields = new Set(circularErrors.map((e) => e.field.split(".")[1]));
        const excludedNamesForId = new Map(excludedIngredients.map((i) => [i.id, i.name]));
        for (const change of changes) {
          if (!circularFields.has(change.ingredient_id)) continue;
          const otherNames = excludedIngredients
            .filter((i) => i.id !== change.ingredient_id)
            .map((i) => i.name);
          change.replacements = change.replacements.filter((rep) =>
            !otherNames.some((name) => {
              const na = rep.name.trim().replace(/\s+/g, "").toLowerCase();
              const nb = name.trim().replace(/\s+/g, "").toLowerCase();
              return na === nb || na.includes(nb) || nb.includes(na);
            })
          );
          if (change.replacements.length === 0 && change.judgement === "substitute") {
            change.judgement = "uncertain";
          }
        }
        void excludedNamesForId;
      }
    }

    // 동의어·하위 종류·단순 가공 형태 대체재 필터링 (AI가 프롬프트 규칙을 위반한 경우 코드 레벨에서 차단)
    for (const change of changes) {
      if (change.judgement !== "substitute" || change.replacements.length === 0) continue;
      const excludedIng = excludedIngredients.find((i) => i.id === change.ingredient_id);
      if (!excludedIng) continue;
      const before = change.replacements.length;
      change.replacements = change.replacements.filter(
        (rep) => !isSynonymOrHyponymSubstitute(excludedIng.name, rep.name),
      );
      if (change.replacements.length === 0 && before > 0) {
        change.judgement = "uncertain";
        console.warn(`[verdict] synonym filter: ${excludedIng.name}의 모든 대체재가 동의어/하위 종류 → uncertain`);
      }
    }

    const affectedSteps = delta.affected_steps as StepPatch[];
    const proposedMerges = (delta.merged_base_ids as { base_ingredient_id: string; new_amount: string | null; absorbed_substitute_name: string }[]) ?? [];

    // For undecided ingredients without a confirmed action, use the AI's judgement from changes
    for (const change of changes) {
      const existing = confirmedActions.get(change.ingredient_id);
      if (existing?.type === "undecided") {
        if (change.judgement === "substitute" && change.replacements.length > 0) {
          confirmedActions.set(change.ingredient_id, { type: "substitute", replacements: change.replacements });
        } else if (change.judgement === "optional") {
          confirmedActions.set(change.ingredient_id, { type: "omit" });
        } else if (change.judgement === "method_change") {
          confirmedActions.set(change.ingredient_id, { type: "method_change" });
        }
        // essential/uncertain: leave as undecided (ingredient will be excluded from final list)
      }
    }

    if (excludedIngredients.length !== new Set(excludedIds).size ||
        excludedIngredients.some((ing) => confirmedActions.get(ing.id)?.type === "undecided")) {
      return NextResponse.json({ error: "verdict_failed" }, { status: 422 });
    }
    // The ingredient list remains complete when a proposed merge cannot be verified.
    const picked = [...confirmedActions.values()].flatMap((action) =>
      action.type === "substitute" ? action.replacements : []);
    const keptById = new Map(keptIngredients.map((ing) => [ing.id, ing]));
    const mergedNames = new Set<string>();
    const mergedBaseIds = proposedMerges.filter((merge) => {
      if (!merge || typeof merge.new_amount !== "string") return false;
      const name = merge.absorbed_substitute_name;
      const base = keptById.get(merge.base_ingredient_id);
      const matches = picked.filter((ingredient) => ingredient.name === name);
      if (!base || base.name !== name || !matches.length || mergedNames.has(name) ||
          keptIngredients.filter((ingredient) => ingredient.name === name).length !== 1) return false;

      const proposed = parseMergeAmount(merge.new_amount);
      if (!proposed) return false;
      const amounts = [base, ...matches].map(({ amount }) => parseMergeAmount(amount));
      if (!amounts.every((amount): amount is NonNullable<typeof amount> =>
        amount !== null && amount.unit === proposed.unit)) return false;
      const sum = amounts.reduce((total, amount) => total + amount.value, 0);
      if (Math.abs(proposed.value - sum) > 1e-9) return false;

      mergedNames.add(name);
      return true;
    });
    const stepChanges = excludedIngredients.map(({ id, name }) => {
      const action = confirmedActions.get(id)!;
      return { name, type: action.type, replacements: action.type === "substitute" ? action.replacements : [] };
    });
    const ingredientNames = ingredients.map(({ name }) => name);
    let checked = validateStepPatches(steps, affectedSteps, ingredientNames, stepChanges);
    if (checked.errors.length && v1.ok && checked.failedIndices.length) {
      const failed = new Set(checked.failedIndices);
      const repairPrompt = `단계 수정만 재시도합니다. changes와 merged_base_ids는 빈 배열로 응답하고,
affected_steps에는 아래 요청 인덱스의 수정만 반환하세요. 변경 대상이 아닌 단계는 포함하지 마세요.
확정 재료 변경: ${JSON.stringify(stepChanges)}
검증 오류: ${JSON.stringify(checked.errors)}
재검토할 원본 단계: ${JSON.stringify([...failed].map((step_index) => ({ step_index, text: steps[step_index] })))}`;
      const repaired = await retry503(() => callGeminiVerdict(repairPrompt));
      if (!repaired.ok) return NextResponse.json({ error: repaired.error }, { status: repaired.status });
      if (validateVerdictDelta(repaired.delta).ok) {
        const patches = repaired.delta.affected_steps as StepPatch[];
        if (patches.every(({ step_index }) => failed.has(step_index))) {
          checked = validateStepPatches(steps, [
            ...affectedSteps.filter(({ step_index }) => !failed.has(step_index)),
            ...patches,
          ], ingredientNames, stepChanges);
        }
      }
    }
    if (checked.errors.length) {
      console.warn("Verdict step validation failed:", checked.errors);
      return NextResponse.json({ error: "steps_personalization_failed" }, { status: 422 });
    }
    const finalIngredients = buildFinalIngredients(ingredients, excludedIds, confirmedActions, mergedBaseIds);
    const finalSteps = joinDependentCookingSteps(checked.steps);
    const finalNames = finalIngredients.map(({ name }) => name);

    // Reconstruct changes list to match VerdictResult shape (merge AI changes with confirmed actions)
    const verdictChanges = excludedIngredients.map((ing) => {
      const action = confirmedActions.get(ing.id);
      const aiChange = changes.find((c) => c.ingredient_id === ing.id);

      let judgement: string;
      let replacements: { name: string; amount: string | null; emoji: string | null }[];

      if (action?.type === "substitute") {
        judgement = "substitute";
        replacements = action.replacements.map((r) => ({ name: r.name, amount: r.amount ?? null, emoji: null }));
      } else if (action?.type === "omit") {
        judgement = "optional";
        replacements = [];
      } else if (action?.type === "method_change") {
        judgement = "method_change";
        replacements = [];
      } else {
        judgement = aiChange?.judgement ?? "uncertain";
        replacements = (aiChange?.replacements ?? []).map((r) => ({ name: r.name, amount: r.amount ?? null, emoji: null }));
      }

      return {
        ingredient_id: ing.id,
        judgement,
        replacements,
        reason: aiChange?.reason ?? "",
        difference: aiChange?.difference ?? null,
        cookingTip: aiChange?.cookingTip ?? null,
        tool: aiChange?.tool ?? null,
      };
    });

    return NextResponse.json({
      changes: verdictChanges,
      final_ingredients: finalIngredients,
      final_steps: finalSteps,
      tips: filterCookingTips(sourceTips, finalSteps, [...ingredientNames, ...finalNames], excludedIngredients.map(({ name }) => name)),
      warnings: missingUsageNotes(finalSteps, finalNames),
    });
  } catch (err) {
    console.error("Verdict route error:", err);
    return NextResponse.json({ error: "verdict_failed" }, { status: 500 });
  }
}
