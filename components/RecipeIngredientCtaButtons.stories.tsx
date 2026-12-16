import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RecipeIngredientCtaButtons } from "./RecipeIngredientCtaButtons";

const meta: Meta<typeof RecipeIngredientCtaButtons> = {
  title: "Components/Recipe Ingredient CTA Buttons",
  component: RecipeIngredientCtaButtons,
  parameters: { layout: "padded" },
  argTypes: {
    showPersonalized: { control: "boolean" },
    personalizedDisabled: { control: "boolean" },
    isPersonalizing: { control: "boolean" },
  },
  args: {
    showPersonalized: false,
    personalizedDisabled: false,
    isPersonalizing: false,
    onPersonalize: () => {},
    onUseOriginal: () => {},
  },
};

export default meta;
type Story = StoryObj<typeof RecipeIngredientCtaButtons>;

export const OriginalRecipeOnly: Story = {
  name: "기존 레시피만 가능 — Primary CTA",
};

export const PersonalizedRecipeAvailable: Story = {
  name: "맞춤 레시피 가능 — Primary + Secondary",
  args: { showPersonalized: true },
};

export const ReplacementUnconfirmed: Story = {
  name: "대체 재료 미확인 — 비활성 Primary + Secondary",
  args: { showPersonalized: true, personalizedDisabled: true },
};

export const Personalizing: Story = {
  name: "맞춤 레시피 생성 중 — Loading + Secondary",
  args: { showPersonalized: true, isPersonalizing: true },
};
