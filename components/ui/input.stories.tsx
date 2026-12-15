import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Label } from "./label";
import { Input } from "./input";

const meta: Meta<typeof Input> = {
  title: "UI/Input",
  component: Input,
  tags: ["autodocs"],
  argTypes: {
    disabled: { control: "boolean" },
    placeholder: { control: "text" },
  },
  args: {
    placeholder: "재료명을 입력하세요",
  },
  decorators: [
    (Story) => (
      <div className="w-72">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Input>;

// ── States ──────────────────────────────────
export const Default: Story = {};

export const WithValue: Story = {
  name: "State / Filled",
  args: { defaultValue: "마늘 2쪽" },
};

export const Disabled: Story = {
  name: "State / Disabled",
  args: { disabled: true, placeholder: "비활성 상태" },
};

export const Error: Story = {
  name: "State / Error",
  args: {
    defaultValue: "잘못된 값",
    "aria-invalid": true,
  },
};

// ── With Label ──────────────────────────────────
export const WithLabel: Story = {
  name: "With Label",
  render: (args) => (
    <div className="flex flex-col gap-1.5 w-72">
      <Label htmlFor="ingredient">재료</Label>
      <Input id="ingredient" {...args} />
    </div>
  ),
  args: { placeholder: "재료명을 입력하세요" },
};

export const WithLabelError: Story = {
  name: "With Label / Error",
  render: (args) => (
    <div className="flex flex-col gap-1.5 w-72">
      <Label htmlFor="ingredient-err">재료</Label>
      <Input id="ingredient-err" aria-invalid {...args} />
      <p className="text-xs text-fg-critical-contrast">재료명을 입력해주세요.</p>
    </div>
  ),
  args: { defaultValue: "" },
};
