import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Chip } from "./chip";

const meta: Meta<typeof Chip> = {
  title: "UI/Chip",
  component: Chip,
  tags: ["autodocs"],
  argTypes: {
    isSelected: { control: "boolean" },
    disabled: { control: "boolean" },
    amount: { control: "text" },
    name: { control: "text" },
    size: { control: "radio", options: ["lg", "md"] },
    strikeOnSelect: { control: "boolean" },
  },
  args: {
    name: "대파",
    amount: "1/2대",
    isSelected: false,
    disabled: false,
    size: "lg",
  },
};

export default meta;
type Story = StoryObj<typeof Chip>;

export const Default: Story = {};

export const Selected: Story = {
  args: { isSelected: true },
};

export const SelectedStrike: Story = {
  name: "Selected (없는 재료 · 취소선)",
  args: { isSelected: true, strikeOnSelect: true },
};

export const SizeMd: Story = {
  name: "Size md (피드백 칩)",
  args: { name: "간편한 사용법", amount: null, size: "md" },
};

export const SizeMdSelected: Story = {
  name: "Size md (선택됨)",
  args: { name: "간편한 사용법", amount: null, size: "md", isSelected: true },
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

export const Disabled: Story = {
  args: { disabled: true },
};

export const ChipGrid: Story = {
  name: "Lg Grid / 재료 태그 배치",
  render: () => (
    <div className="p-4 max-w-sm bg-bg-layer-basement rounded-xl">
      <div className="flex flex-wrap gap-2">
        {[
          { name: "닭 가슴살", amount: "200g", selected: false },
          { name: "양파", amount: "1/2개", selected: true },
          { name: "당근", amount: "1/4개", selected: false },
          { name: "대파", amount: "1/2대", selected: false },
          { name: "간장", amount: "2큰술", selected: true },
          { name: "소금", amount: null, selected: false },
        ].map((item) => (
          <Chip
            key={item.name}
            name={item.name}
            amount={item.amount}
            isSelected={item.selected}
            size="lg"
          />
        ))}
      </div>
    </div>
  ),
};

export const FeedbackChipGrid: Story = {
  name: "Md Grid / 피드백 칩 배치",
  render: () => (
    <div className="p-5 max-w-sm bg-bg-layer-default rounded-xl">
      <div className="flex flex-wrap gap-1.5">
        {[
          { name: "간편한 사용법", selected: true },
          { name: "정확한 재료 인식", selected: false },
          { name: "이해하기 쉬운 조리법", selected: false },
          { name: "한눈에 보이는 레시피", selected: true },
          { name: "시간 절약", selected: false },
          { name: "기타", selected: false },
        ].map((item) => (
          <Chip
            key={item.name}
            name={item.name}
            isSelected={item.selected}
            size="md"
          />
        ))}
      </div>
    </div>
  ),
};
