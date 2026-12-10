import type { Meta, StoryObj } from "@storybook/react";
import RecipeIngredientPage from "./RecipeIngredientPage";
import { DUMMY_EXTRACTION } from "@/lib/dummy-data";

const RECIPE_ID = "story-recipe-01";

function seedRecipe(state: object) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(`recipe_${RECIPE_ID}`, JSON.stringify(state));
  }
}

const base = {
  recipeId: RECIPE_ID,
  extraction: DUMMY_EXTRACTION,
  excluded: [],
  replacementStatus: {},
};

seedRecipe(base);

const meta: Meta<typeof RecipeIngredientPage> = {
  title: "Screens/RecipeIngredientPage",
  component: RecipeIngredientPage,
  parameters: {
    layout: "fullscreen",
    nextjs: { appDirectory: true, navigation: { pathname: `/recipe/${RECIPE_ID}` } },
  },
  args: { recipeId: RECIPE_ID },
};

export default meta;
type Story = StoryObj<typeof RecipeIngredientPage>;

/** 재료 미선택 — CTA: "정리된 레시피 보기" 단일 버튼 */
export const AllChecked: Story = {
  decorators: [(Story) => { seedRecipe(base); return <Story />; }],
};

/** 비필수 단일 대체(알룰로스) + 조합 대체(굴소스) 미확인 — CTA 듀얼 버튼, 반영하기 비활성 */
export const NonEssentialExcluded: Story = {
  decorators: [
    (Story) => {
      seedRecipe({ ...base, excluded: ["i6", "i7"], replacementStatus: {} });
      return <Story />;
    },
  ],
};

/** 비필수 조합 대체(굴소스 → 간장+설탕+액젓) 보유 확인 — CTA 듀얼 버튼, 반영하기 활성 */
export const NonEssentialExcludedResolved: Story = {
  decorators: [
    (Story) => {
      seedRecipe({
        ...base,
        excluded: ["i6"],
        replacementStatus: { 간장: "have" },
      });
      return <Story />;
    },
  ],
};

/** 비필수 조합 대체(스리라차 → 고추장+식초) 보유 확인 + 비필수 단일(알룰로스 → 설탕) 보유 확인 — 반영하기 활성 */
export const ComboSubstitutionResolved: Story = {
  decorators: [
    (Story) => {
      seedRecipe({
        ...base,
        excluded: ["i7", "i8"],
        replacementStatus: { 설탕: "have", 고추장: "have" },
      });
      return <Story />;
    },
  ],
};

/** 필수 재료(팽이버섯) 제외 — CTA: 힌트 + "재료 그대로 정리하기" 단일 버튼 */
export const EssentialExcluded: Story = {
  decorators: [
    (Story) => {
      seedRecipe({ ...base, excluded: ["i1"] });
      return <Story />;
    },
  ],
};

/** 조합 대체(굴소스 → 간장+설탕+액젓) 없어요 → 재판정 불가 — CTA 듀얼 버튼, 반영하기 비활성 + 힌트 */
export const ReplacementFailed: Story = {
  decorators: [
    (Story) => {
      seedRecipe({
        ...base,
        excluded: ["i6"],
        replacementStatus: { 간장: "dont_have" },
      });
      return <Story />;
    },
  ],
};
