const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const ts = require("typescript");

const compiled = ts.transpileModule(readFileSync("lib/ingredient-resolution.ts", "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const resolutionModule = { exports: {} };
new Function("exports", compiled)(resolutionModule.exports);
const { isReplacementAvailable, resolveIngredientCta, resolveSubstituteStatus } = resolutionModule.exports;

test("substitute status requires an explicit user response", () => {
  assert.equal(resolveSubstituteStatus(undefined, true), "unconfirmed");
  assert.equal(resolveSubstituteStatus("unconfirmed", false), "unconfirmed");
});

test("have confirms the available replacement independently of omission", () => {
  assert.equal(resolveSubstituteStatus("have", true), "substitute");
  assert.equal(resolveSubstituteStatus("have", false), "substitute");
  assert.equal(resolveSubstituteStatus("have", null), "substitute");
});

test("dont_have follows the omission capability", () => {
  assert.equal(resolveSubstituteStatus("dont_have", true), "omit");
  assert.equal(resolveSubstituteStatus("dont_have", false), "unresolvable");
  assert.equal(resolveSubstituteStatus("dont_have", null), "uncertain");
  assert.equal(resolveSubstituteStatus("dont_have", undefined), "uncertain");
});

test("clearing a response returns to unconfirmed", () => {
  assert.equal(resolveSubstituteStatus(undefined, true), "unconfirmed");
});

test("CTA waits for all substitute confirmations before enabling personalization", () => {
  assert.equal(resolveIngredientCta([]), "none");
  assert.equal(resolveIngredientCta(["substitute_unconfirmed"]), "unconfirmed");
  assert.equal(resolveIngredientCta(["substitute_have", "substitute_omitted"]), "ready");
  assert.equal(resolveIngredientCta(["optional", "substitute_have"]), "ready");
});

test("any unresolved or uncertain ingredient blocks personalization", () => {
  assert.equal(resolveIngredientCta(["essential_missing"]), "unresolvable");
  assert.equal(resolveIngredientCta(["substitute_required", "substitute_have"]), "unresolvable");
  assert.equal(resolveIngredientCta(["substitute_uncertain", "substitute_unconfirmed"]), "uncertain");
  assert.equal(resolveIngredientCta(["uncertain", "substitute_have"]), "uncertain");
});

test("a missing ingredient cannot serve as another missing ingredient's substitute", () => {
  const excluded = [
    { id: "source", name: "굴소스" },
    { id: "missing-soy", name: "간장" },
  ];
  assert.equal(isReplacementAvailable([{ name: "간장" }, { name: "설탕" }], excluded, "source"), false);
  assert.equal(isReplacementAvailable([{ name: "참치액" }], excluded, "source"), true);
  assert.equal(isReplacementAvailable([{ name: "굴소스" }], excluded, "source"), true);
});
