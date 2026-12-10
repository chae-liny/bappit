import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Input } from "./input";
import { Label } from "./label";

const meta: Meta<typeof Label> = {
  title: "UI/Label",
  component: Label,
  tags: ["autodocs"],
  args: {
    children: "재료 이름",
  },
};

export default meta;
type Story = StoryObj<typeof Label>;

export const Default: Story = {};

export const WithInput: Story = {
  name: "With Input",
  render: (args) => (
    <div className="flex flex-col gap-1.5 w-64">
      <Label htmlFor="demo" {...args} />
      <Input id="demo" placeholder="입력하세요" />
    </div>
  ),
  args: { children: "재료 이름" },
};

export const DisabledGroup: Story = {
  name: "With Disabled Input",
  render: (args) => (
    <div className="flex flex-col gap-1.5 w-64" data-disabled="true">
      <Label htmlFor="demo-dis" {...args} />
      <Input id="demo-dis" disabled placeholder="비활성" />
    </div>
  ),
  args: { children: "재료 이름 (비활성)" },
};
