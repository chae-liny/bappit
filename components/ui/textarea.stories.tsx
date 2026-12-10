import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Label } from "./label";
import { Textarea } from "./textarea";

const meta: Meta<typeof Textarea> = {
  title: "UI/Textarea",
  component: Textarea,
  tags: ["autodocs"],
  argTypes: {
    disabled: { control: "boolean" },
    placeholder: { control: "text" },
  },
  args: {
    placeholder: "레시피 메모를 입력하세요",
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof Textarea>;

export const Default: Story = {};

export const WithValue: Story = {
  name: "State / Filled",
  args: { defaultValue: "간장 2큰술, 참기름 1작은술, 다진 마늘 1작은술을 섞어 양념장을 만든다." },
};

export const Disabled: Story = {
  name: "State / Disabled",
  args: { disabled: true, placeholder: "비활성 상태입니다" },
};

export const Error: Story = {
  name: "State / Error",
  args: { "aria-invalid": true, defaultValue: "잘못된 내용" },
};

export const WithLabel: Story = {
  name: "With Label",
  render: (args) => (
    <div className="flex flex-col gap-1.5 w-80">
      <Label htmlFor="memo">메모</Label>
      <Textarea id="memo" {...args} />
    </div>
  ),
  args: { placeholder: "레시피 메모를 입력하세요" },
};
