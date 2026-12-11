export type ExtractionStatus = "complete" | "partial" | "unreadable" | "multiple_recipes";

// M2 AI: "essential" = 요리 정체성 유지에 반드시 필요 (보수적 분류)
// "substitutable" = 역할은 있지만 대체 가능
// "optional" = 생략 가능
// "uncertain" = 정보 부족으로 확정 불가
export type IngredientImportance = "essential" | "substitutable" | "optional" | "uncertain";

export interface SubstituteInfo {
  judgement: "substitute" | "optional" | "method_change" | "uncertain";
  replacements: { name: string; amount: string | null }[];
  guidance: string;        // 1~2문장 실질적 행동 안내
  taste_note?: string | null;
  tool?: string | null;    // method_change 시 필요한 도구
}

export interface Ingredient {
  id: string;
  name: string;
  amount: string | null;
  category?: "main" | "seasoning" | "other";
  emoji?: string | null;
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
  taste_note?: string | null;
  tool?: { name: string } | null;
}

export interface FinalIngredient {
  name: string;
  amount: string | null;
  category?: "main" | "seasoning" | "other";
  emoji?: string | null;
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
  imageDataUrl?: string;
  extraction: ExtractionResult;
  excluded: string[];
  correctedIngredients?: Ingredient[]; // 사용자가 편집·확정한 재료 목록 (기본 레시피의 기준)
  verdict?: VerdictResult;
  verdictId?: string;
  replacementStatus: Record<string, ReplacementStatus>;
}
