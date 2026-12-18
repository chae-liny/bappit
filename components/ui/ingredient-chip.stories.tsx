import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { IngredientChip } from "./ingredient-chip";

const meta: Meta<typeof IngredientChip> = {
  title: "UI/IngredientChip",
  component: IngredientChip,
  tags: ["autodocs"],
  argTypes: {
    isSelected: { control: "boolean" },
    disabled: { control: "boolean" },
    amount: { control: "text" },
    name: { control: "text" },
  },
  args: {
    name: "대파",
    amount: "1/2대",
    isSelected: false,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<typeof IngredientChip>;

export const Default: Story = {};

export const Selected: Story = {
  args: { isSelected: true },
};

export const NoAmount: Story = {
  args: { name: "소금", amount: null },
};

export const SelectedNoAmount: Story = {
  args: { name: "소금", amount: null, isSelected: true },
};

export const LongName: Story = {
  args: { name: "닭 가슴살 (냉동)", amount: "200g" },
};

export const DetailedAmount: Story = {
  name: "보충 설명이 있는 수량",
  args: { name: "양배추", amount: "1/6통 (170g, 채썬것 세주먹정도)" },
};

export const AmountOnlyInParentheses: Story = {
  name: "괄호 안에만 수량이 있는 경우",
  args: { name: "양배추", amount: "채 썬 것 (170g, 세 주먹 정도)" },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const ChipGrid: Story = {
  name: "Grid / 여러 태그 배치",
  render: () => (
    <div className="p-4 max-w-sm bg-bg-layer-basement rounded-xl">
      <div className="flex flex-wrap gap-2">
        {[
          { name: "닭 가슴살", amount: "200g", selected: false },
          { name: "양파", amount: "1/2개", selected: true },
          { name: "당근", amount: "1/4개", selected: false },
          { name: "대파", amount: "1/2대", selected: false },
          { name: "간장", amount: "2큰술", selected: true },
          { name: "설탕", amount: "1작은술", selected: false },
          { name: "참기름", amount: "1작은술", selected: false },
          { name: "소금", amount: null, selected: false },
          { name: "다진 마늘", amount: "1큰술", selected: false },
        ].map((item) => (
          <IngredientChip
            key={item.name}
            name={item.name}
            amount={item.amount}
            isSelected={item.selected}
          />
        ))}
      </div>
    </div>
  ),
};
