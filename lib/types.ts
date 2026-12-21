export type ExtractionStatus = "complete" | "partial" | "unreadable" | "multiple_recipes";

// M2 AI: "essential" = 요리 정체성 유지에 반드시 필요 (보수적 분류)
// "substitutable" = 역할은 있지만 대체 가능
// "optional" = 생략 가능
// "uncertain" = 정보 부족으로 확정 불가
export type IngredientImportance = "essential" | "substitutable" | "optional" | "uncertain";

// 단일 대체 후보 (우선순위 순으로 최대 3개)
export interface SubstituteCandidate {
  priority: number;
  replacements: { name: string; amount: string | null }[];
  guidance: string;
  taste_note?: string | null;
}

export interface SubstituteInfo {
  judgement: "substitute" | "optional" | "method_change" | "uncertain";
  replacements: { name: string; amount: string | null }[]; // 1순위 후보 재료 목록
  candidates?: SubstituteCandidate[]; // 복수 대체 후보 (우선순위 순, 최대 3개)
  guidance: string;        // 1~2문장 실질적 행동 안내
  taste_note?: string | null;
  tool?: string | null;    // method_change 시 필요한 도구
  can_omit?: boolean | null;       // substitute → 없어요 시 생략 가능 여부. null이면 판단 불가
  omit_note?: string | null;       // 생략 시 맛/식감 변화 안내
  method_change_fallback?: string | null; // 없어요+생략불가 시 조리법 변경 대안
}

export interface Ingredient {
  id: string;
  name: string;
  amount: string | null;
  suggested_amount?: string | null; // 원본 수량이나 단위가 없을 때 표시할 추정값
  category?: "main" | "seasoning" | "other";
  emoji?: string | null;
  is_key_ingredient?: boolean; // 요리 중심 주재료 여부 (레시피당 최대 4개)
  importance?: IngredientImportance;
  importance_reason?: string;
  substitute_info?: SubstituteInfo | null;
}

export interface ExtractionResult {
  status: ExtractionStatus;
  title: string | null;
  emoji?: string | null;
  intro?: string | null;
  cook_time?: string | null;
  serving_size?: string | null;
  cooking_method?: string | null;
  ingredients: Ingredient[];
  steps: string[];
  cooking_steps_version?: number;
  source_tips: string[];
  source: string | null;
  warnings: string[];
}

export type VerdictJudgement = "essential" | "substitute" | "optional" | "uncertain" | "method_change";

export interface Replacement {
  name: string;
  amount: string | null;
  emoji?: string | null;
}

export interface IngredientChange {
  ingredient_id: string;
  judgement: VerdictJudgement;
  replacements: Replacement[];
  reason: string;
  difference?: string | null;  // 대체 시 맛·식감 차이 (substitute)
  cookingTip?: string | null;  // 대체·조리법 변경 방법 (substitute, method_change)
  /** @deprecated use difference */
  taste_note?: string | null;
  tool?: { name: string } | null;
}

export interface FinalIngredient {
  name: string;
  amount: string | null;
  suggested_amount?: string | null; // 원본 수량이나 단위가 없을 때 표시할 추정값
  category?: "main" | "seasoning" | "other";
  emoji?: string | null;
  is_key_ingredient?: boolean;
}

export interface VerdictResult {
  changes: IngredientChange[];
  final_ingredients: FinalIngredient[];
  final_steps: string[];
  tips: string[];
  warnings: string[];
}

export type OverallVerdict =
  | "지금 만들 수 있어요"
  | "대체재를 확인해 주세요"
  | "레시피를 더 확인해 주세요"
  | "추가 재료가 필요해요";

export type ReplacementStatus = "unconfirmed" | "have" | "dont_have";

export interface RecipeState {
  recipeId: string;
  journeyId?: string; // 한 분석 흐름(제출→결과→저장)을 연결하는 식별자
  inputType?: "image" | "text" | "sample"; // 입력 방식 — 샘플 체험과 실제 업로드 구분
  imageDataUrl?: string;
  inputHash?: string; // 입력(이미지/텍스트) 해시 — verdict 캐시 키에 사용
  extraction: ExtractionResult;
  excluded: string[];
  correctedIngredients?: Ingredient[]; // 사용자가 편집·확정한 재료 목록 (기본 레시피의 기준)
  canonicalKeyIngredientIds?: string[]; // 최초 확정된 주재료 ID 목록 (기준 데이터, 이후 변경 불가)
  verdict?: VerdictResult;
  verdictId?: string;
  verdictSource?: "basic" | "personalized"; // 탭 표시 여부 판별: "personalized"일 때만 탭 노출
  replacementStatus: Record<string, ReplacementStatus>;
}
