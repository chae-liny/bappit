const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const ts = require("typescript");

const compiled = ts.transpileModule(readFileSync("lib/cooking-steps.ts", "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const stepModule = { exports: {} };
new Function("exports", compiled)(stepModule.exports);
const { COOKING_STEPS_VERSION, filterCookingTips, isCriticalStepIssue, isStepArray, joinDependentCookingSteps, missingUsageNotes, normalizeCookingSentence, sourceStepIssues, stepStyleIssues, validateStepPatches } = stepModule.exports;

const names = ["올리브유", "토마토", "달걀", "간장", "진간장", "멸치액젓", "설탕", "케첩", "피자치즈", "파슬리"];
const source = [
  "팬에 올리브유 두르고 자른 토마토 2개 넣어서 볶아주다가 토마토 한쪽으로 밀고 계란 2개 깨트려 스크램블을 해주세요.",
  "팬 중간에 공간 만들고 간장 1스푼 끓여 준 다음에 골고루 섞어주고 진간장 1/2큰술, 멸치액젓 1/4작은술, 설탕 1/2작은술과 케찹 1스푼 피자치즈 뿌려서 한번 더 볶아준 뒤 파슬리 뿌려주면 끝.",
];
const normalized = [
  "팬에 올리브유를 두르고, 자른 토마토 2개를 넣어 볶아요.",
  "토마토를 팬 한쪽으로 밀고, 달걀 2개를 깨뜨려 스크램블을 만들어요.",
  "팬 가운데 공간을 만들어 간장 1스푼을 넣고 끓여요.",
  "토마토와 달걀, 간장을 골고루 섞어요.",
  "진간장 1/2큰술, 멸치액젓 1/4작은술, 설탕 1/2작은술, 케첩 1스푼을 넣어요.",
  "피자치즈를 뿌리고 한 번 더 볶아요.",
  "파슬리를 뿌려 마무리해요.",
];

test("토마토 달걀 원문은 거부하고 목적별 7단계는 원문 정보와 대조한다", () => {
  assert.ok(stepStyleIssues(source).length);
  assert.deepEqual(sourceStepIssues(source[0], normalized.slice(0, 2), names), []);
  assert.deepEqual(sourceStepIssues(source[1], normalized.slice(2), names, source[0]), []);
  assert.ok(sourceStepIssues(source[1], [...normalized.slice(2, 6), "버터와 파슬리를 뿌려 마무리해요."], [...names, "버터"], source[0]).length);
  assert.ok(sourceStepIssues(source[0], [normalized[1], normalized[0]], names).length);
  assert.ok(sourceStepIssues(source[0], [normalized[0].replace("2개", "3개"), normalized[1]], names).length);
});

test("짧은 비가열 레시피는 한 단계, 다른 긴 레시피는 목적별로 분리한다", () => {
  assert.equal(isStepArray([" "]), false);
  assert.deepEqual(sourceStepIssues("참치 기름을 빼고 마요네즈 2큰술을 넣고 섞어주세요.", [
    "참치 기름을 빼고 마요네즈 2큰술을 넣어 섞어요.",
  ], ["참치", "마요네즈"]), []);
  const soup = "감자 2개를 썰고 물 300ml를 넣어 중불에서 10분 끓인 뒤 된장을 섞어주세요.";
  assert.deepEqual(sourceStepIssues(soup, [
    "감자 2개를 썰어요.",
    "물 300ml를 넣어 중불에서 10분 끓여요.",
    "된장을 섞어요.",
  ], ["감자", "된장"]), []);
  assert.ok(sourceStepIssues(soup, ["감자 2개를 썰고 물 300ml를 넣어 약불에서 10분 끓인 뒤 된장을 섞어요."], ["감자", "된장"]).length);
});

test("대체와 생략은 관련 단계만 바꾸고 관련 없는 순서와 텍스트를 그대로 유지한다", () => {
  const changes = [{ name: "케첩", type: "substitute", replacements: [{ name: "토마토소스", amount: "1스푼" }] }, { name: "파슬리", type: "omit" }];
  const patches = [
    { step_index: 4, new_text: normalized[4].replace("케첩", "토마토소스") },
    { step_index: 6, new_text: "" },
  ];
  const result = validateStepPatches(normalized, patches, names, changes);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.steps, [...normalized.slice(0, 4), patches[0].new_text, normalized[5]]);
  for (const bad of [
    [...patches, { step_index: 0, new_text: "" }],
    [patches[0], patches[0], patches[1]],
    [{ ...patches[0], new_text: patches[0].new_text.replace("멸치액젓 1/4작은술, ", "") }, patches[1]],
    [{ ...patches[0], new_text: patches[0].new_text.replace("토마토소스 1스푼", "토마토소스 2스푼") }, patches[1]],
    [{ ...patches[0], new_text: "토마토소스 1스푼과 나머지 재료를 넣고 볶은 뒤 섞어요." }, patches[1]],
  ]) assert.ok(validateStepPatches(normalized, bad, names, changes).errors.length);
});

test("API 경로는 실패한 원본 그룹만 재시도하고 맞춤 결과에서 손대지 않은 단계를 그대로 반환한다", async () => {
  const Module = require("node:module");
  const { join } = require("node:path");
  const { NextRequest } = require("next/server");
  const savedResolve = Module._resolveFilename;
  const savedExtension = require.extensions[".ts"];
  const savedFetch = global.fetch;
  const savedKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "fixture-provider";
  Module._resolveFilename = function (id, ...args) {
    return savedResolve.call(this, id.startsWith("@/") ? join(process.cwd(), id.slice(2)) : id, ...args);
  };
  require.extensions[".ts"] = (mod, file) => mod._compile(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText, file);
  try {
    const extract = require("../app/api/extract/route.ts");
    const verdict = require("../app/api/verdict/route.ts");
    const ingredients = names.map((name, index) => ({
      id: `i${index}`, name, category: "main", importance: "optional", amount: null,
      substitute_info: name === "케첩"
        ? { judgement: "substitute", replacements: [{ name: "토마토소스", amount: "1스푼" }], can_omit: null }
        : null,
    }));
    const extracted = { status: "complete", title: "토마토 달걀 볶음", ingredients, steps: source, source_tips: ["토마토 2개를 볶아줘요.", "남은 음식은 밀폐 용기에 보관해요."] };
    const successDelta = {
      changes: [{ ingredient_id: "i9", judgement: "optional", replacements: [] }],
      affected_steps: [
        { step_index: 4, new_text: normalized[4].replace("케첩", "토마토소스") },
        { step_index: 6, new_text: "" },
      ],
      merged_base_ids: [],
    };
    const calls = [];
    const reply = (data) => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] });
    const responses = [
      extracted,
      { groups: [{ index: 0, steps: normalized.slice(0, 2) }, { index: 1, steps: [source[1]] }] },
      { groups: [{ index: 1, steps: normalized.slice(2) }] },
      { ...successDelta, affected_steps: [
        { ...successDelta.affected_steps[0], new_text: successDelta.affected_steps[0].new_text.replace("토마토소스 1스푼", "토마토소스 2스푼") },
        successDelta.affected_steps[1],
      ] },
      { changes: [], merged_base_ids: [], affected_steps: [successDelta.affected_steps[0]] },
      extracted,
      { groups: [] },
      { groups: [] },
    ];
    global.fetch = async (_url, options) => {
      const prompt = JSON.parse(options.body).contents[0].parts.at(-1).text;
      calls.push(prompt);
      assert.ok(responses.length, "API must not exceed its retries");
      return reply(responses.shift());
    };
    function requestExtraction() {
      const form = new FormData();
      form.set("text", source.join("\n"));
      return new NextRequest("http://localhost/api/extract", { method: "POST", body: form });
    }
    const raw = await extract.POST(requestExtraction());
    assert.equal(raw.status, 200);
    const data = await raw.json();
    assert.equal(data.cooking_steps_version, COOKING_STEPS_VERSION);
    assert.deepEqual(data.steps, normalized);
    assert.deepEqual(data.source_tips, ["남은 음식은 밀폐 용기에 보관해요."]);
    assert.ok(calls[0].includes(source[0]));
    assert.deepEqual(JSON.parse(calls[2].split("\n").at(-1)).groups.map(({ index }) => index), [1]);
    const customized = await verdict.POST(new NextRequest("http://localhost/api/verdict", {
      method: "POST",
      body: JSON.stringify({
        cooking_steps_version: data.cooking_steps_version, steps: data.steps, ingredients: data.ingredients,
        excludedIds: ["i7", "i9"], replacementStatus: { i7: "have" },
        sourceTips: ["파슬리를 올려요.", "토마토소스 1스푼을 넣어요."],
      }),
    }));
    assert.equal(customized.status, 200);
    const result = await customized.json();
    assert.deepEqual(result.tips, []);
    assert.deepEqual(result.final_steps, [...normalized.slice(0, 4), successDelta.affected_steps[0].new_text, normalized[5]]);
    assert.ok(result.final_ingredients.some(({ name, amount }) => name === "토마토소스" && amount === "1스푼"));
    assert.ok(!result.final_ingredients.some(({ name }) => ["케첩", "파슬리"].includes(name)));
    assert.match(calls[4], /재검토할 원본 단계: \[\{"step_index":4/);
    const rejected = await extract.POST(requestExtraction());
    assert.equal(rejected.status, 422);
    assert.deepEqual(await rejected.json(), { error: "steps_normalization_failed" });
    assert.equal(responses.length, 0);
  } finally {
    Module._resolveFilename = savedResolve;
    if (savedExtension) require.extensions[".ts"] = savedExtension;
    else delete require.extensions[".ts"];
    global.fetch = savedFetch;
    if (savedKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = savedKey;
  }
});


test("앞 단계에 의존하는 짧은 동작만 묶고 정보와 다른 조리 목적은 보존한다", () => {
  const steps = ["두부 한 모와 대파를 넣어줘요!", "중불에서 10분 동안 푹 끓여줘요.", "불을 끄고 후추를 뿌려요."].map(normalizeCookingSentence);
  assert.deepEqual(joinDependentCookingSteps(steps), [
    "두부 한 모와 대파를 넣고 중불에서 10분 동안 푹 끓여요.", "불을 끄고 후추를 뿌려요.",
  ]);
  assert.equal(normalizeCookingSentence("고루고루 섞어주세요"), "골고루 섞어요.");
  assert.deepEqual(joinDependentCookingSteps(["간장을 넣어요.", "감자를 푹 삶아요."]), ["간장을 넣어요.", "감자를 푹 삶아요."]);
  assert.deepEqual(joinDependentCookingSteps(normalized), normalized);
});

test("SNS 장식 문자와 번호가 붙은 단계를 정규화한다", () => {
  // 물결표 + 주세요 조합
  assert.equal(normalizeCookingSentence("볶아주세요~"), "볶아요.");
  assert.equal(normalizeCookingSentence("볶아주세요~!"), "볶아요.");
  // 번호 접두사
  assert.equal(normalizeCookingSentence("1. 마늘을 볶아요."), "마늘을 볶아요.");
  assert.equal(normalizeCookingSentence("2) 간장을 넣어요."), "간장을 넣어요.");
  // 이미 OK인 형식은 변경 없음
  assert.equal(normalizeCookingSentence("마늘을 볶아요."), "마늘을 볶아요.");
  // 반 큰술 / 1/2큰술 / 0.5큰술은 동일 수량으로 비교
  assert.deepEqual(
    sourceStepIssues("마요네즈 반 큰술을 넣어 섞어주세요.", ["마요네즈 1/2큰술을 넣어 섞어요."], ["마요네즈"]),
    []
  );
  assert.deepEqual(
    sourceStepIssues("마요네즈 1/2큰술을 넣어 섞어주세요.", ["마요네즈 0.5큰술을 넣어 섞어요."], ["마요네즈"]),
    []
  );
});

test("범위 수량 표기를 균일하게 비교한다", () => {
  // 2~3개와 2개 3개를 모두 가진 경우
  assert.deepEqual(
    sourceStepIssues("감자 2~3개를 넣어요.", ["감자 2~3개를 넣어요."], ["감자"]),
    []
  );
  // AI가 범위를 풀어서 반환해도 통과
  assert.deepEqual(
    sourceStepIssues("감자 2~3개를 넣어요.", ["감자 2개에서 3개를 넣어요."], ["감자"]),
    []
  );
  // 실제 수량 변경은 여전히 실패
  assert.ok(
    sourceStepIssues("감자 2~3개를 넣어요.", ["감자 4~5개를 넣어요."], ["감자"]).length
  );
  // 분수 → 소수 정규화: 1/2큰술과 0.5큰술은 동일
  assert.deepEqual(
    sourceStepIssues("간장 1/2큰술을 넣어요.", ["간장 0.5큰술을 넣어요."], ["간장"]),
    []
  );
});

test("스타일 이슈는 isCriticalStepIssue에서 필수 이슈와 구분된다", () => {
  const styleIssues = stepStyleIssues(["볶으세요."]);
  assert.ok(styleIssues.length, "볶으세요 형식은 style 이슈를 갖는다");
  assert.ok(styleIssues.every((issue) => !isCriticalStepIssue(issue)), "style 이슈는 critical이 아니다");
  // 필수 이슈 (알려진 재료 추가)는 critical — names에 등록된 재료가 source에 없이 추가된 경우
  const mandatoryIssues = sourceStepIssues("마늘을 볶아요.", ["마늘과 올리브유를 볶아요."], ["마늘", "올리브유"]);
  assert.ok(mandatoryIssues.some(isCriticalStepIssue), "재료 추가는 critical 이슈다");
});

test("팁은 조리법 중복 및 제외된 재료를 제거하고 불완전한 정보는 별도로 안내한다", () => {
  const steps = ["두부와 대파를 넣고 중불에서 10분 동안 끓여요."];
  const names = ["두부", "대파", "고춧가루"];
  assert.deepEqual(filterCookingTips(["중불로 10분간 끓여줘요. 남으면 밀폐 용기에 보관해요.", "남으면 밀폐 용기에 보관해요!", null], steps, names),
    ["남으면 밀폐 용기에 보관해요."]);
  assert.deepEqual(filterCookingTips(["두부를 중불에서 10분 끓여요.", "고춧가루를 따로 준비해요."], steps, names, ["고춧가루"]), []);
  assert.deepEqual(missingUsageNotes(steps, names), ["고춧가루: 조리 순서에 사용 시점이 명시되어 있지 않아요."]);
});
