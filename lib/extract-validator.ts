// AI 응답 스키마 검증
// 형식 오류(타입·필수 필드 누락) → 재시도 트리거
// 내용 오류(허용되지 않은 재료 등) → 별도 처리

// ── 동의어·하위 종류 판별 ────────────────────────────────────────────────────

// 단순 수식어 차이만 있는 재료명: 대체재가 원본 재료의 하위 종류임을 나타냄
const HYPONYM_MODIFIERS = new Set([
  "진", "연", "국", "왜", "조선",        // 간장·된장 종류 접두사
  "백", "흑", "적", "청", "흰",          // 색상·계열
  "사각", "원형", "납작", "길쭉",        // 형태
  "다진", "채", "갈은", "으깬",          // 가공 형태
  "건조", "냉동", "생",                  // 보존 상태
  "저지방", "무지방", "탈지", "전지",    // 지방 함량
]);

// 표기만 다른 완전한 동의어 쌍 (방향 무관)
const FOOD_SYNONYM_PAIRS = new Set<string>([
  "달걀|계란", "계란|달걀",
]);

function normIngName(s: string): string {
  return s.trim().replace(/\s+/g, "").toLowerCase();
}

/**
 * 대체재가 원본 재료의 동의어·하위 종류·단순 가공 형태인지 판별.
 *
 * true 반환 조건 (무의미한 자기 대체):
 *   1. 완전 동일명 (정규화 후)
 *   2. 알려진 동의어 쌍 (달걀↔계란)
 *   3. 하위 종류: substitute가 original을 포함 + 차이가 수식어만 (어묵→사각어묵)
 *   4. 가공 형태: original이 substitute를 포함 + 차이가 수식어만 (다진마늘→마늘)
 *
 * 순수 문자열 포함만으로는 판정하지 않음 — 반드시 수식어 조건 충족 필요.
 * 허용 예시: 진간장→양조간장, 흑설탕→백설탕 (서로 포함 관계 없음 → false)
 */
export function isSynonymOrHyponymSubstitute(original: string, substitute: string): boolean {
  if (!original || !substitute) return false;
  const a = normIngName(original);
  const b = normIngName(substitute);
  if (!a || !b) return false;

  // 1. 완전 동일
  if (a === b) return true;

  // 2. 알려진 동의어
  if (FOOD_SYNONYM_PAIRS.has(`${a}|${b}`)) return true;

  // 3. 하위 종류: b(대체재)가 a(원본)를 포함하고 차이가 수식어뿐
  if (b.length > a.length && b.includes(a)) {
    const idx = b.indexOf(a);
    const diff = (b.slice(0, idx) + b.slice(idx + a.length)).trim();
    if (diff && HYPONYM_MODIFIERS.has(diff)) return true;
  }

  // 4. 가공 형태: a(원본)가 b(대체재)를 포함하고 차이가 수식어뿐
  if (a.length > b.length && a.includes(b)) {
    const idx = a.indexOf(b);
    const diff = (a.slice(0, idx) + a.slice(idx + b.length)).trim();
    if (diff && HYPONYM_MODIFIERS.has(diff)) return true;
  }

  return false;
}

// ────────────────────────────────────────────────────────────────────────────

const VALID_STATUSES = new Set(["complete", "partial", "unreadable", "multiple_recipes"]);
const VALID_CATEGORIES = new Set(["main", "seasoning", "other"]);
const VALID_IMPORTANCES = new Set(["essential", "substitutable", "optional", "uncertain"]);
const VALID_SUBSTITUTE_JUDGEMENTS = new Set(["substitute", "optional", "method_change", "uncertain"]);

export interface ValidationError {
  field: string;
  message: string;
}

export type ValidationResult =
  | { ok: true }
  | { ok: false; errors: ValidationError[] };

export function validateExtraction(raw: unknown): ValidationResult {
  const errors: ValidationError[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: [{ field: "root", message: "not an object" }] };
  }

  const r = raw as Record<string, unknown>;

  // status
  if (!VALID_STATUSES.has(r.status as string)) {
    errors.push({ field: "status", message: `invalid: ${r.status}` });
  }

  // ingredients
  if (!Array.isArray(r.ingredients)) {
    errors.push({ field: "ingredients", message: "must be array" });
  } else {
    const ids = new Set<string>();
    r.ingredients.forEach((ing, idx) => {
      if (!ing || typeof ing !== "object") {
        errors.push({ field: `ingredients[${idx}]`, message: "not an object" });
        return;
      }
      const i = ing as Record<string, unknown>;
      if (typeof i.id !== "string" || !i.id) {
        errors.push({ field: `ingredients[${idx}].id`, message: "missing" });
      } else if (ids.has(i.id)) {
        errors.push({ field: `ingredients[${idx}].id`, message: `duplicate: ${i.id}` });
      } else {
        ids.add(i.id as string);
      }
      if (typeof i.name !== "string" || !i.name) {
        errors.push({ field: `ingredients[${idx}].name`, message: "missing" });
      }
      if (!VALID_CATEGORIES.has(i.category as string)) {
        errors.push({ field: `ingredients[${idx}].category`, message: `invalid: ${i.category}` });
      }
      if (!VALID_IMPORTANCES.has(i.importance as string)) {
        errors.push({ field: `ingredients[${idx}].importance`, message: `invalid: ${i.importance}` });
      }
      // substitute_info 구조 검증 (있는 경우)
      if (i.substitute_info !== null && i.substitute_info !== undefined) {
        const si = i.substitute_info as Record<string, unknown>;
        if (!VALID_SUBSTITUTE_JUDGEMENTS.has(si.judgement as string)) {
          errors.push({ field: `ingredients[${idx}].substitute_info.judgement`, message: `invalid: ${si.judgement}` });
        }
        if (!Array.isArray(si.replacements)) {
          errors.push({ field: `ingredients[${idx}].substitute_info.replacements`, message: "must be array" });
        }
        if (si.judgement === "substitute" && typeof si.can_omit !== "boolean" && si.can_omit !== null) {
          errors.push({ field: `ingredients[${idx}].substitute_info.can_omit`, message: "must be boolean or null" });
        }
        if (si.judgement === "optional" && si.can_omit !== true) {
          errors.push({ field: `ingredients[${idx}].substitute_info.can_omit`, message: "optional judgement must be omittable" });
        }
      }
    });
  }

  // steps
  if (!Array.isArray(r.steps)) {
    errors.push({ field: "steps", message: "must be array" });
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

export interface ImportanceContradiction {
  ingredientId: string;
  ingredientName: string;
  issue: string;
  correction: { importance: string };
}

/**
 * 구조적 모순 검증: importance="essential"이면서 substitute_info가 non-null인 경우
 * (스키마 규칙: essential → substitute_info=null)
 * 판단 근거 없는 키워드 검사는 하지 않고, 구조화된 필드 조합만 검사한다.
 */
export function detectImportanceContradictions(raw: unknown): ImportanceContradiction[] {
  const result: ImportanceContradiction[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return result;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.ingredients)) return result;

  for (const ing of r.ingredients as Record<string, unknown>[]) {
    if (!ing || typeof ing !== "object") continue;
    const id = String(ing.id ?? "");
    const name = String(ing.name ?? "");
    const importance = ing.importance as string;

    if (importance !== "essential") continue;
    const si = ing.substitute_info as Record<string, unknown> | null | undefined;
    if (si === null || si === undefined) continue;

    // essential이면 substitute_info는 null이어야 하는데 non-null임 → 모순
    const judgement = si.judgement as string;
    const canOmit = si.can_omit === true;

    let corrected = "uncertain";
    if (judgement === "substitute" || judgement === "method_change") {
      corrected = "substitutable";
    } else if (judgement === "optional" || canOmit) {
      corrected = "optional";
    }

    result.push({
      ingredientId: id,
      ingredientName: name,
      issue: `essential+substitute_info.judgement="${judgement}"`,
      correction: { importance: corrected },
    });
  }

  return result;
}

export function validateVerdict(raw: unknown): ValidationResult {
  const errors: ValidationError[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: [{ field: "root", message: "not an object" }] };
  }

  const r = raw as Record<string, unknown>;

  if (!Array.isArray(r.final_ingredients)) {
    errors.push({ field: "final_ingredients", message: "must be array" });
  } else {
    r.final_ingredients.forEach((fi, idx) => {
      if (!fi || typeof fi !== "object") {
        errors.push({ field: `final_ingredients[${idx}]`, message: "not an object" });
        return;
      }
      const f = fi as Record<string, unknown>;
      if (typeof f.name !== "string" || !f.name) {
        errors.push({ field: `final_ingredients[${idx}].name`, message: "missing" });
      }
    });
  }

  if (!Array.isArray(r.final_steps)) {
    errors.push({ field: "final_steps", message: "must be array" });
  }

  if (!Array.isArray(r.changes)) {
    errors.push({ field: "changes", message: "must be array" });
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

// New delta schema: AI returns only changes + affected_steps + merged_base_ids.
// Server derives final_ingredients and final_steps deterministically.
function normalizeIngName(name: string): string {
  return name.trim().replace(/\s+/g, "").toLowerCase();
}

function isSameIngredientName(a: string, b: string): boolean {
  const na = normalizeIngName(a);
  const nb = normalizeIngName(b);
  return na === nb || na.includes(nb) || nb.includes(na);
}

export interface SemanticError {
  type: "unknown_ingredient" | "circular_substitute";
  field: string;
  message: string;
}

export function validateVerdictChangesSemantics(
  changes: Array<{
    ingredient_id: string;
    judgement: string;
    replacements: Array<{ name: string; amount?: string | null }>;
  }>,
  excludedIngredients: Array<{ id: string; name: string }>,
): SemanticError[] {
  const errors: SemanticError[] = [];
  const excludedIds = new Set(excludedIngredients.map((i) => i.id));

  for (const change of changes) {
    if (!excludedIds.has(change.ingredient_id)) {
      errors.push({
        type: "unknown_ingredient",
        field: `changes.${change.ingredient_id}.ingredient_id`,
        message: `${change.ingredient_id}는 없는 재료 목록에 없어요`,
      });
      continue;
    }

    const otherExcluded = excludedIngredients.filter((i) => i.id !== change.ingredient_id);
    for (const rep of change.replacements) {
      for (const other of otherExcluded) {
        if (isSameIngredientName(rep.name, other.name)) {
          errors.push({
            type: "circular_substitute",
            field: `changes.${change.ingredient_id}.replacements`,
            message: `${rep.name}은(는) 없는 재료(${other.name})와 같아요`,
          });
        }
      }
    }
  }

  return errors;
}

export function validateVerdictDelta(raw: unknown): ValidationResult {
  const errors: ValidationError[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, errors: [{ field: "root", message: "not an object" }] };
  }

  const r = raw as Record<string, unknown>;

  if (!Array.isArray(r.changes)) {
    errors.push({ field: "changes", message: "must be array" });
  } else {
    (r.changes as unknown[]).forEach((c, idx) => {
      if (!c || typeof c !== "object" || Array.isArray(c)) {
        errors.push({ field: `changes[${idx}]`, message: "not an object" });
        return;
      }
      const change = c as Record<string, unknown>;
      if (typeof change.ingredient_id !== "string") {
        errors.push({ field: `changes[${idx}].ingredient_id`, message: "must be string" });
      }
      if (typeof change.judgement !== "string") {
        errors.push({ field: `changes[${idx}].judgement`, message: "must be string" });
      }
      if (!Array.isArray(change.replacements)) {
        errors.push({ field: `changes[${idx}].replacements`, message: "must be array" });
      }
    });
  }

  if (!Array.isArray(r.affected_steps)) {
    errors.push({ field: "affected_steps", message: "must be array" });
  } else {
    (r.affected_steps as unknown[]).forEach((s, idx) => {
      if (!s || typeof s !== "object" || Array.isArray(s)) {
        errors.push({ field: `affected_steps[${idx}]`, message: "not an object" });
        return;
      }
      const step = s as Record<string, unknown>;
      if (typeof step.step_index !== "number") {
        errors.push({ field: `affected_steps[${idx}].step_index`, message: "must be number" });
      }
      if (typeof step.new_text !== "string") {
        errors.push({ field: `affected_steps[${idx}].new_text`, message: "must be string" });
      }
    });
  }

  if (!Array.isArray(r.merged_base_ids)) {
    errors.push({ field: "merged_base_ids", message: "must be array" });
  }

  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}
