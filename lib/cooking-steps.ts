// This version identifies steps checked at the API boundary, not legacy extracted prose.
export const COOKING_STEPS_VERSION = 2;

export function isStepArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 &&
    value.every((step) => typeof step === "string" && step.trim().length > 0);
}

const actions = [
  ["prepare", /(?:썰|자르|자른|채\s*썰|다지|다진|손질|씻)/g],
  ["fry", /(?:볶)/g],
  ["sear", /(?:구워|굽|구운|부쳐|부치)/g],
  ["boil", /(?:끓|삶)/g],
  ["steam", /(?:쪄|찌고|찌는|찐)/g],
  ["scramble", /스크램블/g],
  ["mix", /(?:섞|버무리|버무려)/g],
  ["finish", /(?:마무리|뿌려\s*주면\s*끝)/g],
] as const;

function actionSequence(text: string): string[] {
  const matches = actions.flatMap(([name, pattern]) =>
    Array.from(text.matchAll(pattern), (match) => ({ name, index: match.index }))
      // Adjectives like "자른 토마토" describe an ingredient, not a new action.
      .filter(({ index }) => !/^(?:자른|다진|구운|찐)/.test(text.slice(index))));
  return matches.sort((a, b) => a.index - b.index).map(({ name }) => name)
    .filter((name, index, sequence) => index === 0 || name !== sequence[index - 1]);
}

const nativeNumbers: Record<string, string> = { 한: "1", 두: "2", 세: "3", 네: "4", 다섯: "5", 여섯: "6", 반: "1/2" };

const AMOUNT_UNITS = "작은술|큰술|스푼|시간|인분|마리|ml|kg|g|cm|분|초|개|쪽|장|컵|봉|모|알|줌|T|t|도";

function amounts(text: string): string[] {
  const numeric = text
    .replace(/(?<![가-힣])(?:한|두|세|네|다섯|여섯|반)(?=\s*(?:큰술|작은술|스푼|시간|인분|마리|개|쪽|장|컵|봉|모|알|줌))/g,
      (value) => nativeNumbers[value])
    // Expand range notation "2~3개" → "2개 3개" so both bounds are captured uniformly
    .replace(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*~\\s*(\\d+(?:\\.\\d+)?)\\s*(${AMOUNT_UNITS})`, "gi"),
      (_, from, to, unit) => `${from}${unit} ${to}${unit}`);
  return Array.from(numeric.matchAll(new RegExp(`(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?)\\s*(?:${AMOUNT_UNITS})`, "gi")),
    ([amount]) => {
      const normalized = amount.replace(/\s+/g, "").replace(/T$/, "큰술").replace(/t$/, "작은술").toLowerCase();
      // Normalize simple fractions to decimals (1/2큰술 → 0.5큰술) for cross-format comparison
      return normalized.replace(/^(\d+)\/(\d+)/, (_, num, den) => {
        const val = Number(num) / Number(den);
        return Number.isFinite(val) && val > 0 ? String(val) : `${num}/${den}`;
      });
    });
}

function heat(text: string): string[] {
  return Array.from(text.matchAll(/(?:센\s*불|강불|중강불|중불|중약불|약불|약한\s*불|불을\s*끄)/g),
    ([value]) => value.replace(/\s+/g, "").replace("센불", "강불").replace("약한불", "약불"));
}

function canonical(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "").replace(/계란/g, "달걀").replace(/케찹/g, "케첩");
}

function differsByOneInsertion(shorter: string, longer: string): boolean {
  if (longer.length !== shorter.length + 1) return false;
  const difference = [...shorter].findIndex((letter, index) => letter !== longer[index]);
  return difference === -1 || shorter.slice(difference) === longer.slice(difference + 1);
}

const quantifiedMention = new RegExp(
  "(?<![\\p{L}\\p{N}])([가-힣]{2,})([ \\t]*)(\\d+(?:[./]\\d+)?)(?:[ \\t]*(" +
    AMOUNT_UNITS + "))?(?=[을를이가는은와과](?=\\s|[,.;)]|$)|\\s*(?:[,;·)]|\\.(?!\\d)|$)|\\s+(?:넣|더하|섞|뿌리|붓|부어))",
  "gu",
);

// Require one plausible ingredient with an independently extracted matching quantity.
// Replace just the name span, leaving the observed quantity and punctuation intact.
export function correctIngredientOcr(
  step: string,
  ingredients: readonly { name: string; amount: string | null }[],
): string {
  const knownMentions = ingredientMatchesWithOffsets(step, ingredients.map(({ name }) => name));
  return step.replace(quantifiedMention, (match, word: string, _space: string, count: string, unit: string | undefined, offset: number) => {
    const token = canonical(word);
    if (coversIngredientWord(knownMentions, offset, word.length)) return match;

    const candidates = ingredients.filter(({ name, amount }) => {
      const known = name.trim();
      if (!/^[가-힣]{3,}$/.test(known)) return false;
      const target = canonical(known);
      const observed = token.normalize("NFD");
      const expected = target.normalize("NFD");
      const similar = differsByOneInsertion(token, target) || differsByOneInsertion(target, token) ||
        (token.length === target.length && observed.length === expected.length &&
          [...observed].filter((letter, index) => letter !== expected[index]).length === 1);
      return similar && String(amount ?? "").replace(/\s+/g, "") === count + (unit ?? "");
    });
    return candidates.length === 1 ? candidates[0].name.trim() + match.slice(word.length) : match;
  });
}

function ingredientPattern(names: string[]): RegExp {
  const terms = [...new Set(names.map(canonical).filter(Boolean))].sort((a, b) => b.length - a.length);
  return new RegExp(terms.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") || "(?!)", "g");
}

function ingredientMatchesWithOffsets(text: string, names: string[]) {
  // The aliases have the same length, so these matches still index the original text.
  const normalized = text.replace(/계란/g, "달걀").replace(/케찹/g, "케첩");
  const pattern = new RegExp(ingredientPattern(names).source.split("|").map((term) =>
    term.replace(/([가-힣])(?=[가-힣])/g, "$1\\s*")).join("|"), "gi");
  return [...normalized.matchAll(pattern)];
}

function coversIngredientWord(matches: RegExpExecArray[], offset: number, length: number): boolean {
  return matches.some((match) => match.index <= offset && match.index + match[0].length === offset + length);
}

function mentions(text: string, names: string[]): string[] {
  return canonical(text).match(ingredientPattern(names)) ?? [];
}

function includesSequence<T>(expected: T[], actual: T[]): boolean {
  let position = 0;
  for (const item of actual) if (item === expected[position]) position++;
  return position === expected.length;
}

function sameAmounts(before: string[], after: string[]): boolean {
  return JSON.stringify([...before].sort()) === JSON.stringify([...after].sort());
}

// Korean verb stem + 아요/어요 based on vowel harmony (after removing trailing 기).
// Returns null for stems too irregular to convert safely (e.g. 르-irregular: 자르다→잘라요).
function gerundToHaeyo(stem: string): string | null {
  if (!stem) return null;
  // 하다 verbs: 완성하기→완성해요
  if (stem.endsWith("하")) return stem.slice(0, -1) + "해요";
  // Causative 이: 끓이기→끓여요, 녹이기→녹여요
  if (stem.endsWith("이") && stem.length > 1) return stem.slice(0, -1) + "여요";
  const code = stem.charCodeAt(stem.length - 1);
  if (code < 0xAC00 || code > 0xD7A3) return null;
  const offset = code - 0xAC00;
  const choseong = Math.floor(offset / (21 * 28));
  const jungseong = Math.floor((offset % (21 * 28)) / 28);
  const jongseong = offset % 28;
  // 르-irregular (초성 ㄹ=5 + ㅡ=18 + 받침 없음=0): 자르다→잘라요, 흐르다→흘러요 — leave to AI
  if (choseong === 5 && jungseong === 18 && jongseong === 0) return null;
  // ㅏ=0, ㅗ=8 → 아요; others → 어요
  return stem + ((jungseong === 0 || jungseong === 8) ? "아요" : "어요");
}

// Apply only local wording fixes that do not change ingredients or cooking conditions.
export function normalizeCookingSentence(value: string): string {
  let sentence = value.trim()
    // Strip leading step numbers like "1. " or "2) "
    .replace(/^\d+[.)]\s+/, "")
    // Remove pictographic emoji that carry no recipe information
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/\s+/g, " ").trim()
    // Wording fixes
    .replace(/고루\s*고루|골고루\s*잘|잘\s*골고루/g, "골고루")
    .replace(/한번 더/g, "한 번 더")
    .replace(/더\s*추가(?=해)/g, "추가")
    // Strip trailing decoration before 주세요/줘요 conversion so the lookAhead works
    .replace(/[~!]+$/, "")
    .replace(/([아어여해려워])\s*(?:줘요|주세요)(?=[.!?]*$)/, "$1요")
    .replace(/[.!?~]+$/, "");
  // Convert ~기 gerund ending to 해요체 (볶기→볶아요, 끓이기→끓여요)
  // and trailing completion nouns (완성→완성해요) when not already in 해요체
  if (sentence && !/[가-힣]요$/.test(sentence)) {
    const gerundMatch = sentence.match(/^([\s\S]*?)([가-힣]+)(기)$/);
    if (gerundMatch) {
      const [, prefix, stem] = gerundMatch;
      const haeyo = gerundToHaeyo(stem);
      if (haeyo !== null) sentence = prefix + haeyo;
    } else {
      sentence = sentence.replace(/(완성|마무리|완료)$/, "$1해요");
    }
  }
  return sentence ? `${sentence}.` : "";
}

// An addition followed only by a subjectless heating/mixing instruction
// shares the same purpose. Keep explicit transitions and new subjects intact.
export function joinDependentCookingSteps(steps: string[]): string[] {
  const result: string[] = [];
  for (const step of steps) {
    const previous = result.at(-1);
    const dependent = /^(?:(?:그대로|푹|충분히|골고루|잘|가볍게|한소끔|강불|센\s*불|중강불|중불|중약불|약불|약한\s*불|약|\d+(?:\.\d+)?\s*(?:분|초|시간)|에서|동안|로)\s*)*(?:끓여요|익혀요|볶아요|삶아요|섞어요|버무려요)\.$/.test(step);
    const addition = previous?.match(/(넣어요|부어요|추가해요|더해요)\.$/);
    if (previous && addition && dependent && !actionSequence(previous).length &&
        !/(?:나중에|따로|다시|한\s*번\s*더)/.test(previous)) {
      const connectors: Record<string, string> = { 넣어요: "넣고", 부어요: "붓고", 추가해요: "추가하고", 더해요: "더하고" };
      result[result.length - 1] = previous.slice(0, addition.index) + connectors[addition[1]] + " " + step;
    } else {
      result.push(step);
    }
  }
  return result;
}

export function stepStyleIssues(steps: string[]): string[] {
  return steps.flatMap((step, index) => {
    const problems: string[] = [];
    if (!/[가-힣]요\.$/.test(step.trim()) || /(?:주세요|세요)\.$/.test(step.trim()) || /[.!?]\s+\S|\n|^\s*\d+[.)]\s/.test(step)) {
      problems.push("use one unnumbered 해요체 sentence ending with a period");
    }
    if (actionSequence(step).length > 1) problems.push("separate distinct cooking purposes");
    return problems.map((problem) => `step ${index + 1}: ${problem}`);
  });
}

// Derive boundary hints from explicit transitions and a new garnish after a
// quantified ingredient. These are evidence spans, not rewritten instructions.
export function cookingPurposeHints(source: string, names: string[]): string[] {
  const breaks = new Set<number>();
  for (const cue of source.matchAll(/(?:주다가|다가|다음에|한\s*뒤|볶아준\s*뒤|섞어\s*주고)\s+/g)) {
    const boundary = cue.index + cue[0].length;
    const left = actionSequence(source.slice(0, boundary));
    const right = actionSequence(source.slice(boundary));
    if (left.length && right.length && left.at(-1) !== right[0]) breaks.add(boundary);
  }
  for (const match of source.matchAll(/(?:큰술|작은술|스푼|[Tt])\s+([가-힣]+)(?:을|를)?\s+뿌려/g)) {
    const name = canonical(match[1]);
    if (names.some((known) => name === canonical(known) || name === canonical(known) + "을" || name === canonical(known) + "를")) {
      breaks.add(match.index + match[0].indexOf(match[1]));
    }
  }
  const indices = [0, ...[...breaks].sort((a, b) => a - b), source.length];
  return indices.slice(0, -1).map((start, index) => source.slice(start, indices[index + 1]).trim()).filter(Boolean);
}

export function sourceStepIssues(source: string, steps: string[], names: string[], earlierSource = ""): string[] {
  const result = steps.join(" ");
  const issues = stepStyleIssues(steps);
  const originalActions = actionSequence(source);
  const normalizedActions = actionSequence(result);
  // The source sometimes expresses finish as “뿌려주면 끝”. A final
  // sprinkling sentence preserves that action without repeating the filler.
  if (originalActions.at(-1) === "finish" && normalizedActions.at(-1) !== "finish" &&
      /뿌려\s*주면\s*끝/.test(source) && /뿌려(?:줘)?요\.$/.test(steps.at(-1) ?? "")) {
    normalizedActions.push("finish");
  }
  if (steps.length < cookingPurposeHints(source, names).length) issues.push("do not merge the indicated purpose boundaries");
  if (originalActions.join() !== normalizedActions.join()) issues.push("preserve the recognized cooking actions and their order");
  if (!sameAmounts(amounts(source), amounts(result))) issues.push("preserve the quantities, duration and temperatures");
  if (heat(source).join() !== heat(result).join()) issues.push("preserve the heat settings");
  const originalNames = mentions(source, names);
  const normalizedNames = mentions(result, names);
  const unique = (values: string[]) => [...new Set(values)];
  const establishedNames = mentions(earlierSource, names);
  if (!includesSequence(unique(originalNames), normalizedNames) ||
      normalizedNames.some((name) => !originalNames.includes(name) && !establishedNames.includes(name))) {
    issues.push("preserve ingredient mentions and their order without adding ingredients");
  }
  return issues;
}

export function isCriticalStepIssue(issue: string): boolean {
  return !/^step \d+: /.test(issue);
}

export type StepPatch = { step_index: number; new_text: string };
type StepChange = { name: string; type: string; replacements?: { name: string; amount: string | null }[] };

export function validateStepPatches(
  base: string[], patches: StepPatch[], ingredientNames: string[], changes: StepChange[],
): { steps: string[]; errors: string[]; failedIndices: number[] } {
  const errors: string[] = [];
  const failed = new Set<number>();
  const edits = new Map<number, string>();
  const replacements = changes.flatMap((change) => change.replacements ?? []);
  const names = [...ingredientNames, ...replacements.map(({ name }) => name)];
  const excluded = new Set(changes.map(({ name }) => canonical(name)));
  const allowed = new Set(ingredientNames.map(canonical).filter((name) => !excluded.has(name)));
  replacements.forEach(({ name }) => allowed.add(canonical(name)));
  const report = (index: number, message: string) => {
    errors.push(`step ${index}: ${message}`);
    if (Number.isInteger(index) && index >= 0 && index < base.length) failed.add(index);
  };
  for (const patch of patches) {
    const i = patch.step_index;
    if (!Number.isInteger(i) || i < 0 || i >= base.length || edits.has(i)) {
      report(i, "invalid or duplicate patch index");
    } else {
      edits.set(i, normalizeCookingSentence(patch.new_text));
    }
  }
  const result = base.flatMap((original, i) => {
    const before = mentions(original, names);
    const relevant = changes.filter(({ name }) => before.includes(canonical(name)));
    const edited = edits.get(i);
    if (relevant.length === 0) {
      if (edited !== undefined) report(i, "unrelated steps must remain byte-for-byte unchanged");
      return [original];
    }
    if (edited === undefined) {
      report(i, "missing patch for an excluded ingredient");
      return [original];
    }
    const after = mentions(edited, names);
    const preserved = before.filter((name) => !excluded.has(name));
    if (!includesSequence(preserved, after) || after.some((name) => !allowed.has(name))) {
      report(i, "retain unrelated ingredients and remove excluded ingredients");
    }
    const expectedReplacements = relevant.flatMap((change) => change.replacements ?? []);
    const allowedHere = new Set([...preserved, ...expectedReplacements.map(({ name }) => canonical(name))]);
    const unknownQuantified = (text: string) => {
      const knownMentions = ingredientMatchesWithOffsets(text, names);
      return [...text.matchAll(quantifiedMention)]
        .filter((match) => !isCookingCondition(match[4] ?? "") &&
          !coversIngredientWord(knownMentions, match.index, match[1].length))
        .map(([, word]) => canonical(word));
    };
    const originalUnknown = unknownQuantified(original);
    if (after.some((name) => !allowedHere.has(name)) ||
        unknownQuantified(edited).some((name) => !originalUnknown.includes(name))) {
      report(i, "unrelated ingredient added");
    }
    for (const { name, amount } of expectedReplacements) {
      if (!after.includes(canonical(name))) report(i, "missing replacement ingredient");
      // A recipe-level amount is required where the source step gives a quantity
      // for this ingredient. Do not repeat the full quantity at later mentions.
      const quantified = relevant.some((change) => change.replacements?.some((r) => r.name === name) &&
        amountsAfterIngredient(original, change.name, names).length > 0);
      if (quantified && amount && !includesSequence(amounts(amount), amountsAfterIngredient(edited, name, names))) {
        report(i, "replacement quantity does not match the confirmed quantity");
      }
    }
    for (const name of new Set(preserved)) {
      if (!includesSequence(amountsAfterIngredient(original, name, names), amountsAfterIngredient(edited, name, names))) {
        report(i, "unrelated ingredient quantity changed");
      }
    }
    const beforeActions = actionSequence(original);
    const afterActions = actionSequence(edited);
    const canChangeMethod = relevant.some(({ type }) => type === "method_change");
    const solelyOmitted = relevant.every(({ type }) => type === "omit") && preserved.length === 0;
    if (!edited && (!solelyOmitted || beforeActions.length > 1 ||
        /(?:다시|한\s*번\s*더|계속|뒤집|골고루\s*섞)/.test(original))) {
      report(i, "deletion would remove a retained cooking action");
    }
    if (edited) {
      for (const issue of stepStyleIssues([edited])) report(i, issue);
      if (!canChangeMethod && beforeActions.join() !== afterActions.join()) report(i, "preserve unrelated cooking actions");
      if (heat(original).join() !== heat(edited).join() ||
          !sameAmounts(amounts(original).filter(isCookingCondition), amounts(edited).filter(isCookingCondition))) {
        report(i, "preserve time, temperature and heat settings");
      }
    }
    return edited ? [edited] : [];
  });
  if (!result.length) errors.push("the recipe must contain a cooking step");
  return { steps: result, errors, failedIndices: [...failed] };
}

function isCookingCondition(amount: string): boolean {
  return /(?:시간|분|초|도)$/.test(amount) && !amount.endsWith("인분");
}

function amountsAfterIngredient(text: string, name: string, names: string[]): string[] {
  const found = ingredientMatchesWithOffsets(text, names);
  return found.flatMap((match, i) => {
    if (canonical(match[0]) !== canonical(name)) return [];
    const tail = text.slice(match.index + match[0].length, found[i + 1]?.index);
    const quantity = tail.match(/^\s*(?:을|를|은|는)?\s*((?:\d|한|두|세|네|다섯|여섯|반)(?:[^,.;]|\.(?=\d))*)/);
    return quantity ? amounts(quantity[1]).filter((amount) => !isCookingCondition(amount)) : [];
  });
}

// Only supplementary source information is eligible for the tips section.
const TIP_NOISE = /맛있게\s*드세요|즐거운\s*식사|꼭\s*만들어|팔로우|구독|좋아요|감사합니다|시청해|봐\s*주세요|응원해/;

// 기존 저장본에도 같은 기준을 적용한다. 동점이면 원래 팁 순서를 유지한다.
export function selectCookingTips(tips: unknown): string[] {
  if (!Array.isArray(tips)) return [];
  const candidates = tips.filter((tip): tip is string => typeof tip === "string" && tip.trim().length > 0);
  if (candidates.length <= 2) return candidates;

  const score = (tip: string): number => {
    let value = 0;
    if (/(?:타지|눌어붙|질겨|뭉치|분리되|넘치|익지|설익|굳지|실패|주의|방지|않도록|않게|너무|과하게)/.test(tip)) value += 4;
    if (/(?:불\s*조절|불을|약불|중불|강불|온도|시간|분\s*(?:간|정도)|물기|수분|익힘|식감|농도|간을|간이|섞|볶|끓|굽|데치)/.test(tip)) value += 2;
    if (/(?:보관|냉장|냉동|남은)/.test(tip)) value += 1;
    return value;
  };

  return candidates
    .map((tip, index) => ({ tip, index, priority: score(tip) }))
    .sort((a, b) => b.priority - a.priority || a.index - b.index)
    .slice(0, 2)
    .sort((a, b) => a.index - b.index)
    .map(({ tip }) => tip);
}

function tipFingerprint(text: string): string {
  return canonical(text)
    .replace(/(?:중불|약불|강불)에서/g, (match) => match.replace("에서", ""))
    .replace(/(?:동안|골고루|충분히|잘|주세요|줘요|해요|요)/g, "")
    .replace(/[^\p{L}\p{N}/]/gu, "");
}

function bigrams(text: string): Set<string> {
  return new Set(Array.from({ length: Math.max(0, text.length - 1) }, (_, i) => text.slice(i, i + 2)));
}

function tipActionsFor(text: string): string[] {
  const result = actionSequence(text);
  // Addition is meaningful for tip comparison but is not, by itself, a new
  // cooking purpose between preparing an ingredient and heating it.
  return result.length ? result : /(?:넣|부어|붓|더해|추가)/.test(text) ? ["add"] : [];
}

function repeatsCookingInfo(tip: string, step: string, names: string[]): boolean {
  const left = tipFingerprint(tip);
  const right = tipFingerprint(step);
  if (!left || !right) return false;
  if (right.includes(left)) return true;

  if (/(?:보관|주의|방지|않도록|않게|때문|더 맛|더 부드|타지|식감|눌어붙)/.test(tip)) {
    // Additional reasons, warnings, or storage advice are not exact instructions.
    return false;
  }

  const tipActions = tipActionsFor(tip);
  const stepActions = tipActionsFor(step);
  const tipIngredients = mentions(tip, names);
  const stepIngredients = mentions(step, names);
  const sameConditions = includesSequence(amounts(tip), amounts(step)) && includesSequence(heat(tip), heat(step));
  const hasAnchor = tipIngredients.length > 0 || amounts(tip).length > 0 || heat(tip).length > 0;
  if (hasAnchor && tipActions.length && includesSequence(tipActions, stepActions) &&
      includesSequence(tipIngredients, stepIngredients) && sameConditions) return true;

  const grams = bigrams(left);
  const shared = [...grams].filter((gram) => right.includes(gram)).length;
  return sameConditions && left.length >= 8 && shared / grams.size >= 0.85;
}

export function filterCookingTips(
  tips: unknown, steps: string[], names: string[], excluded: string[] = [],
): string[] {
  if (!Array.isArray(tips)) return [];
  const result: string[] = [];
  const blocked = new Set(excluded.map(canonical));
  for (const item of tips) {
    if (typeof item !== "string" || TIP_NOISE.test(item)) continue;
    const retained: string[] = [];
    for (const sentence of item.trim().split(/(?<=[.!?])\s+|\n+/)) {
      const tip = normalizeCookingSentence(sentence);
      if (!/[가-힣]요\.$/.test(tip) || /(?:주세요|세요)\.$/.test(tip)) continue;
      if (mentions(tip, names).some((name) => blocked.has(name))) continue;
      if ([...steps, ...result, ...retained].some((previous) => repeatsCookingInfo(tip, previous, names))) continue;
      retained.push(tip);
    }
    if (retained.length) result.push(retained.join(" "));
  }
  return selectCookingTips(result);
}

export function missingUsageNotes(steps: string[], names: string[]): string[] {
  const mentioned = new Set(mentions(steps.join(" "), names));
  const missing = [...new Set(names.filter((name) => name.trim() && !mentioned.has(canonical(name))))];
  return missing.length ? [`${missing.join(", ")}: 조리 순서에 사용 시점이 명시되어 있지 않아요.`] : [];
}

function hasBatchim(char: string): boolean {
  const code = char.charCodeAt(0);
  if (code < 0xAC00 || code > 0xD7A3) return false;
  return (code - 0xAC00) % 28 !== 0;
}

function adjustParticle(ingName: string, particle: string): string {
  const last = ingName.at(-1) ?? "";
  const batchim = hasBatchim(last);
  if (particle === "을" || particle === "를") return batchim ? "을" : "를";
  if (particle === "이" || particle === "가") return batchim ? "이" : "가";
  if (particle === "은" || particle === "는") return batchim ? "은" : "는";
  if (particle === "과" || particle === "와") return batchim ? "과" : "와";
  return particle;
}

// Remove amounts already shown in the ingredient list from cooking step text.
// Keeps time/temperature amounts (분·초·시간·도) and skips ingredients
// appearing more than once in a step (divided-use pattern).
export function removeIngredientAmounts(
  steps: string[],
  ingredients: { name: string; amount: string | null }[],
): string[] {
  const toStrip = ingredients.filter(
    ({ amount }) => amount && !/^\d[\d./~\s]*\s*(?:분|초|시간|도)/.test(amount),
  );
  if (toStrip.length === 0) return steps;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return steps.map((step) => {
    let result = step;
    for (const { name, amount } of toStrip) {
      if (!amount) continue;
      if ((result.match(new RegExp(esc(name), "g"))?.length ?? 0) > 1) continue;
      const pattern = new RegExp(
        `(${esc(name)})\\s+${esc(amount)}(을|를|이|가|은|는|과|와)?`,
        "g",
      );
      result = result.replace(pattern, (_, n, p) =>
        p ? n + adjustParticle(n, p) : n,
      );
    }
    return result;
  });
}
