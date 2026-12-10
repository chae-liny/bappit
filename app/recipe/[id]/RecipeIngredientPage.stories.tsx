import type { Meta, StoryObj } from "@storybook/react";
import RecipeIngredientPage from "./RecipeIngredientPage";
import { DUMMY_EXTRACTION } from "@/lib/dummy-data";

// Seed sessionStorage so the component can load
function withRecipe(recipeId: string) {
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(
      `recipe_${recipeId}`,
      JSON.stringify({
        recipeId,
        extraction: DUMMY_EXTRACTION,
        excluded: [],
        replacementStatus: {},
      })
    );
  }
}

const RECIPE_ID = "story-recipe-01";
withRecipe(RECIPE_ID);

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

export const AllChecked: Story = {};

export const SomeExcluded: Story = {
  decorators: [
    (Story) => {
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `recipe_${RECIPE_ID}`,
          JSON.stringify({
            recipeId: RECIPE_ID,
            extraction: DUMMY_EXTRACTION,
            excluded: ["i3", "i5"],
            replacementStatus: {},
          })
        );
      }
      return <Story />;
    },
  ],
};
