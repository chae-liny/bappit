import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCachedExtraction } from "../extraction-cache";
import { loadRecipe } from "../recipe-store";
import { getCachedVerdict } from "../verdict-cache";
import { EXTRACT_CACHE_VERSION, VERDICT_CACHE_VERSION } from "../ai-config";
import { COOKING_STEPS_VERSION, correctIngredientOcr, validateStepPatches } from "../cooking-steps";
import { patchVerdictWithCanonical } from "../recipe-utils";
import { formatIngredientAmount } from "../utils";
import type { Ingredient } from "../types";

const { verdict, extract } = await vi.hoisted(async () => {
  vi.stubEnv("GEMINI_API_KEY", "fixture-provider");
  return { verdict: await import("../../app/api/verdict/route"), extract: await import("../../app/api/extract/route") };
});

const replacements = [
  { name: "진간장", amount: "1/2큰술" },
  { name: "멸치액젓", amount: "1/4작은술" },
  { name: "설탕", amount: "1/2t" },
];
const ingredients: Ingredient[] = [
  ["고추장", "1"], ["고춧가루", "1"], ["굴소스", "0.5"], ["다진 마늘", "0.5"],
  ["설탕", "2"], ["카레가루", null], ["후추", null], ["물", "7"], ["치즈", null], ["계란", null],
].map(([name, amount], index) => ({
  id: `i${index + 1}`, name: name!, amount, category: "seasoning", emoji: null, importance: "optional",
  ...(index === 2 ? {
    importance: "substitutable",
    substitute_info: { judgement: "substitute", replacements, can_omit: true },
  } : {}),
} as Ingredient));

const steps = [
  "전자레인지 가능한 그릇에 고장1, 고춧가루1, 굴소스0.5, 다진마늘 0.5, 설탕 (단게 싫으신 분들은 1), 카레가루(생략가능), 후추조금, 물넣고 잘 섞어 전자레인지 30초 돌려요.",
  "원하는 치즈를 올려 전자레인지에 1분 30초간 한 번 더 돌려요.",
  "계란을 넣어 잘 섞어요.",
];
const extraction = {
  status: "complete", title: "계란볶이", ingredients, steps, source_tips: [],
  cooking_steps_version: COOKING_STEPS_VERSION,
};

const chiliReplacement = { name: "카이엔페퍼", amount: "1/2작은술" };
const garlicReplacement = { name: "마늘가루", amount: "1/4작은술" };
const comparisonCases = [
  {
    ingredient: "고춧가루", id: "i2", confirmed: [chiliReplacement],
    edited: "전자레인지 가능한 그릇에 고추장 1, 카이엔페퍼 1/2작은술, 굴소스 0.5, 다진 마늘 0.5, 설탕 2, 카레가루, 후추, 물 7을 넣고 잘 섞어 전자레인지 30초 돌려요.",
  },
  {
    ingredient: "굴소스", id: "i3", confirmed: replacements,
    edited: "전자레인지 가능한 그릇에 고추장 1, 고춧가루 1, 진간장 1/2큰술, 멸치액젓 1/4작은술, 설탕 1/2작은술, 다진 마늘 0.5, 설탕, 카레가루, 후추 조금, 물을 넣고 잘 섞어 전자레인지 30초 돌려요.",
  },
  {
    ingredient: "다진 마늘", id: "i4", confirmed: [garlicReplacement],
    edited: "전자레인지 가능한 그릇에 고추장 1, 고춧가루 1, 굴소스 0.5, 마늘가루 1/4작은술, 설탕 2, 카레가루, 후추 조금, 물 7을 넣고 잘 섞어 전자레인지 30초 돌려요.",
  },
];

function mockGemini(data: unknown) {
  const fetch = vi.fn(async () =>
    Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function requestVerdict(baseIngredients: Ingredient[] = ingredients, id = "i3") {
  return verdict.POST(new NextRequest("http://localhost/api/verdict", {
    method: "POST",
    body: JSON.stringify({
      ...extraction, ingredients: baseIngredients, excludedIds: [id], replacementStatus: { [id]: "have" },
    }),
  }));
}

beforeEach(() => vi.spyOn(console, "warn").mockImplementation(() => {}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("조리 단계 OCR 보정", () => {
  it("일치하는 재료와 수량이 하나일 때 이름만 교정한다", () => {
    expect(correctIngredientOcr(steps[0], ingredients)).toBe(steps[0].replace("고장1", "고추장1"));
    expect(correctIngredientOcr("방울토마도 3개를 넣어요.", [{ name: "방울토마토", amount: "3개" }]))
      .toBe("방울토마토 3개를 넣어요.");
    expect(correctIngredientOcr("방울토마도 2개를 넣어요.", [{ name: "방울토마토", amount: "3개" }]))
      .toBe("방울토마도 2개를 넣어요.");
    expect(correctIngredientOcr(steps[0], [...ingredients, { name: "고기장", amount: "1" }]))
      .toBe(steps[0]);
    expect(correctIngredientOcr("고추 1을 넣어요.", [
      { name: "고추", amount: "1" }, { name: "고추장", amount: "1" },
    ])).toBe("고추 1을 넣어요.");
  });

  it("신규 추출은 원본 단계 비교 전에 확인된 오타를 교정한다", async () => {
    const provider = mockGemini(extraction);
    const form = new FormData();
    form.set("text", steps.join("\n"));
    const result = await extract.POST(new NextRequest("http://localhost/api/extract", { method: "POST", body: form }));
    expect(result.status).toBe(200);
    expect((await result.json()).steps).toEqual([steps[0].replace("고장1", "고추장1"), ...steps.slice(1)]);
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it("다른 단계의 재료와 목록에 없는 새 계량 재료는 여전히 거부한다", () => {
    const base = ["굴소스 1t와 설탕 2를 넣어요.", "계란을 넣어요."];
    const changes = [{ name: "굴소스", type: "substitute", replacements: [{ name: "진간장", amount: "1t" }] }];
    const names = ["굴소스", "설탕", "계란"];
    const quantitiesPreserved = "진간장 1t와 설탕 2를 넣어요.";
    expect(validateStepPatches(base, [{ step_index: 0, new_text: quantitiesPreserved }], names, changes).errors)
      .toEqual([]);
    for (const introduced of ["계란, ", "버터 1t, "]) {
      const result = validateStepPatches(base, [{ step_index: 0, new_text: introduced + quantitiesPreserved }], names, changes);
      expect(result.errors).toContain("step 0: unrelated ingredient added");
    }
  });

  it("복합 재료명의 띄어쓰기는 허용하고 새 접두 재료와 유지 수량 변경은 거부한다", () => {
    const base = ["굴소스 1t, 다진마늘 0.5큰술, 버터 2g을 넣어요."];
    const names = ["굴소스", "다진 마늘", "버터"];
    const changes = [{ name: "굴소스", type: "substitute", replacements: [{ name: "진간장", amount: "1t" }] }];
    const valid = "진간장 1작은술, 다진 마늘 1/2큰술, 버터 2g을 넣어요.";
    const check = (new_text: string) => validateStepPatches(base, [{ step_index: 0, new_text }], names, changes).errors;
    expect(check(valid)).toEqual([]);
    expect(check(valid.replace("버터 2g", "땅콩버터 2g"))).toContain("step 0: unrelated ingredient added");
    expect(check(valid.replace("1/2큰술", "1/2작은술"))).toContain("step 0: unrelated ingredient quantity changed");
    expect(check(valid.replace("진간장 1작은술", "진간장 1큰술"))).toContain("step 0: replacement quantity does not match the confirmed quantity");
    expect(check("굴소스 1t, " + valid)).toContain("step 0: retain unrelated ingredients and remove excluded ingredients");
  });
});

describe("원본과 보완 수량", () => {
  it("원본 분량을 유지하고 실제로 누락된 정보만 추정값으로 표시한다", () => {
    expect(formatIngredientAmount("2큰술", "1작은술")).toBe("2T");
    expect(formatIngredientAmount("조금", "1g")).toBe("조금");
    expect(formatIngredientAmount("1/2", "1/2작은술")).toBe("약 1/2t");
    expect(formatIngredientAmount("1 1/2", "11/2작은술")).toBe("1 1/2");
    expect(formatIngredientAmount("2", "3작은술")).toBe("2");
    expect(formatIngredientAmount("2", "적당량")).toBe("2");
    expect(formatIngredientAmount(null, "1~2장")).toBe("1~2장");
    expect(formatIngredientAmount(null, "1장*")).toBe("약 1장");
    expect(formatIngredientAmount(null, "조금")).toBe("조금");
    expect(formatIngredientAmount(null, null)).toBe("적당량");
  });

  it("기존 추출 호출에서 계란볶이의 누락 수량과 단위를 별도 필드에 저장한다", async () => {
    const estimates: Record<string, string> = {
      고추장: "1큰술", 고춧가루: "1작은술", 굴소스: "0.5큰술", "다진 마늘": "0.5작은술",
      설탕: "2작은술", 물: "약 7큰술", 치즈: "1~2장", 계란: "2개",
    };
    const provider = mockGemini({
      ...extraction,
      ingredients: ingredients.map((ingredient) => ({
        ...ingredient, suggested_amount: estimates[ingredient.name],
      })),
    });
    const form = new FormData();
    form.set("text", steps.join("\n"));
    const result = await extract.POST(new NextRequest("http://localhost/api/extract", { method: "POST", body: form }));
    expect(result.status).toBe(200);
    const body = await result.json();
    expect(provider).toHaveBeenCalledTimes(1);
    expect(body.ingredients.map(({ amount }: Ingredient) => amount)).toEqual(ingredients.map(({ amount }) => amount));
    expect(body.ingredients.map(({ amount, suggested_amount }: Ingredient) => formatIngredientAmount(amount, suggested_amount)))
      .toEqual(["약 1T", "약 1t", "약 0.5T", "약 0.5t", "약 2t", "적당량", "적당량", "약 7T", "1~2장", "약 2개"]);
    expect(body.steps).toEqual([steps[0].replace("고장1", "고추장1"), ...steps.slice(1)]);
  });
});

describe("계란볶이 저장본 31d4f16f의 API 응답 및 카드 재료", () => {
  const patch = steps[0].replace("고장1", "고추장 1")
    .replace("굴소스0.5, ", "진간장 1/2큰술, 멸치액젓 1/4작은술, ");

  it.each(comparisonCases)("$ingredient 대체의 실제 Gemini 패치가 첫 검증에서 통과한다", async ({ ingredient, id, confirmed, edited }) => {
    const provider = mockGemini({ changes: [], affected_steps: [{ step_index: 0, new_text: edited }], merged_base_ids: [] });
    const base = ingredients.map((item) => item.id === id ? {
      ...item, importance: "substitutable" as const,
      substitute_info: { judgement: "substitute" as const, replacements: confirmed, can_omit: true },
    } : item) as Ingredient[];
    const response = await requestVerdict(base, id);
    expect(response.status).toBe(200);
    expect(provider).toHaveBeenCalledTimes(1);
    const body = await response.json();
    expect(body.final_steps).toEqual([edited, ...steps.slice(1)]);
    const card = patchVerdictWithCanonical(body, [], base, [id]);
    expect(card.final_ingredients.map(({ name }) => name)).not.toContain(ingredient);
    for (const { name, amount } of confirmed) {
      expect(card.final_ingredients).toContainEqual(expect.objectContaining({ name, amount }));
    }
  });

  it.each([
    ["2", "2", ["1/2t", "2"]],
    ["2", "2.5작은술", ["1/2t", "2"]],
    ["2작은술", "99t", ["1/2t", "2작은술"]],
    ["2작은술", "2.5작은술", ["2.5작은술"]],
  ])("설탕 원본 %s, 모델 병합 제안 %s", async (baseAmount, proposed, expected) => {
    const provider = mockGemini({
      changes: [],
      affected_steps: [{ step_index: 0, new_text: patch }],
      merged_base_ids: [{ base_ingredient_id: "i5", absorbed_substitute_name: "설탕", new_amount: proposed }],
    });
    const base = ingredients.map((ingredient) => ingredient.name === "설탕"
      ? { ...ingredient, amount: baseAmount, suggested_amount: baseAmount === "2" ? "약 2t" : null }
      : ingredient);
    const response = await requestVerdict(base);
    expect(response.status).toBe(200);
    expect(provider).toHaveBeenCalledTimes(1);
    const body = await response.json();
    expect(body.final_steps).toEqual([patch, ...steps.slice(1)]);
    const card = patchVerdictWithCanonical(body, [], base, ["i3"]);
    expect(card.final_ingredients.filter(({ name }) => name === "설탕").map(({ amount }) => amount)).toEqual(expected);
    if (baseAmount === "2") {
      expect(card.final_ingredients).toContainEqual(expect.objectContaining({
        name: "설탕", amount: "2", suggested_amount: "약 2t",
      }));
    }
  });

  it("실제로 재료를 추가한 AI 응답은 API에서 422로 반환한다", async () => {
    mockGemini({ changes: [], affected_steps: [{ step_index: 0, new_text: "버터 1t, " + patch }], merged_base_ids: [] });
    const response = await requestVerdict();
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: "steps_personalization_failed" });
  });

  it("저장본과 추출 캐시는 읽을 때 보정하고 지난 맞춤 캐시는 자동 사용하지 않는다", () => {
    const recipeId = "31d4f16f-6f69-491f-b2cd-67c8a4a54699";
    const state = { recipeId, extraction, imageDataUrl: "data:image/png;base64,fixture" };
    const verdict = { changes: [], final_ingredients: ingredients, final_steps: steps };
    const entries = {
      bappit_ext_fixture: JSON.stringify({ extraction, ts: Date.now(), version: EXTRACT_CACHE_VERSION }),
      [`bappit_recipe_${recipeId}`]: JSON.stringify({ state, ts: Date.now(), version: "1" }),
      bappit_verdict_old: JSON.stringify({ verdict, verdictId: "old", ts: Date.now(), version: "vp1" }),
      bappit_verdict_new: JSON.stringify({ verdict, verdictId: "new", ts: Date.now(), version: VERDICT_CACHE_VERSION }),
    };
    const local = { getItem: vi.fn((key: keyof typeof entries) => entries[key]), removeItem: vi.fn() };
    vi.stubGlobal("window", {});
    vi.stubGlobal("localStorage", local);
    vi.stubGlobal("sessionStorage", { getItem: vi.fn().mockReturnValueOnce(JSON.stringify(state)).mockReturnValue(null) });
    const corrected = steps[0].replace("고장1", "고추장1");
    expect(getCachedExtraction("fixture")?.steps[0]).toBe(corrected);
    expect(loadRecipe(recipeId)).toMatchObject({ imageDataUrl: state.imageDataUrl, extraction: { steps: [corrected, ...steps.slice(1)] } });
    expect(loadRecipe(recipeId)?.extraction.steps[0]).toBe(corrected);
    expect(getCachedVerdict("bappit_verdict_old")).toBeNull();
    expect(getCachedVerdict("bappit_verdict_new")?.verdictId).toBe("new");
    expect(local.removeItem).not.toHaveBeenCalled();
  });
});
