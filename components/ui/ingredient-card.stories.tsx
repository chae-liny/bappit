import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { IngredientCard } from "./ingredient-card";

const meta: Meta<typeof IngredientCard> = {
  title: "Components/IngredientCard",
  component: IngredientCard,
  parameters: {
    layout: "padded",
    backgrounds: { default: "white" },
  },
};
export default meta;
type Story = StoryObj<typeof IngredientCard>;

export const Default: Story = {
  name: "기본 (세로)",
  render: () => (
    <div className="grid grid-cols-3 gap-2 max-w-xs">
      <IngredientCard ing={{ name: "밥", amount: "2공기", emoji: "🍚", is_key_ingredient: true }} />
      <IngredientCard ing={{ name: "김치", amount: "150g", emoji: "🥬", is_key_ingredient: true }} />
      <IngredientCard ing={{ name: "베이컨", amount: "3장", emoji: null, is_key_ingredient: true }} />
    </div>
  ),
};

export const Horizontal: Story = {
  name: "가로 (1개 행)",
  render: () => (
    <div className="max-w-xs flex flex-col gap-2">
      <IngredientCard ing={{ name: "닭가슴살", amount: "200g", emoji: "🍗", is_key_ingredient: true }} horizontal />
    </div>
  ),
};

export const EmojiFromMap: Story = {
  name: "이모지 맵 조회 (AI emoji 없음)",
  render: () => (
    <div className="grid grid-cols-2 gap-2 max-w-xs">
      <IngredientCard ing={{ name: "베이컨", amount: "3장", emoji: null, is_key_ingredient: true }} />
      <IngredientCard ing={{ name: "돼지목살", amount: "300g", emoji: null, is_key_ingredient: true }} />
      <IngredientCard ing={{ name: "표고버섯", amount: "100g", emoji: null, is_key_ingredient: true }} />
      <IngredientCard ing={{ name: "파프리카", amount: "1개", emoji: null, is_key_ingredient: true }} />
    </div>
  ),
};

export const EmojiAiFallback: Story = {
  name: "AI 이모지 사용 (맵 없음)",
  render: () => (
    <div className="grid grid-cols-2 gap-2 max-w-xs">
      <IngredientCard ing={{ name: "쑥갓", amount: "50g", emoji: "🌿", is_key_ingredient: true }} />
      <IngredientCard ing={{ name: "한약재", amount: "30g", emoji: "🌿", is_key_ingredient: true }} />
    </div>
  ),
};

export const DefaultFallback: Story = {
  name: "Fallback (맵 없음 + AI emoji 없음)",
  render: () => (
    <div className="grid grid-cols-2 gap-2 max-w-xs">
      <IngredientCard ing={{ name: "알 수 없는 재료", amount: "1개", emoji: null, is_key_ingredient: true }} />
      <IngredientCard ing={{ name: "특수 소스", amount: "2T", emoji: undefined, is_key_ingredient: true }} />
    </div>
  ),
};

export const LayoutConsistency: Story = {
  name: "레이아웃 일관성 — 이모지 유무 혼재",
  render: () => (
    <div className="space-y-4 max-w-xs">
      <p className="text-xs text-fg-neutral-secondary">모든 카드 높이가 동일해야 합니다</p>
      <div className="grid grid-cols-3 gap-2">
        <IngredientCard ing={{ name: "밥", amount: "2공기", emoji: "🍚", is_key_ingredient: true }} />
        <IngredientCard ing={{ name: "김치", amount: "150g", emoji: null, is_key_ingredient: true }} />
        <IngredientCard ing={{ name: "베이컨", amount: "3장", emoji: undefined, is_key_ingredient: true }} />
      </div>
    </div>
  ),
};
