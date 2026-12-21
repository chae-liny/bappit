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

export const Default: Story = {
  parameters: {
    docs: {
      description: {
        story: "기본 상태: 배경 `bg-layer-default`(흰색), 1px 테두리 `stroke-neutral-muted`.",
      },
    },
  },
};

export const Focused: Story = {
  name: "State / Focused",
  args: { autoFocus: true },
  parameters: {
    docs: {
      description: {
        story: "포커스 상태: 테두리 `stroke-brand-weak` 1px + 외곽 링 `bg-brand-weak` 4px.",
      },
    },
  },
};

export const Disabled: Story = {
  name: "State / Disabled",
  args: { disabled: true, placeholder: "비활성 상태입니다" },
};

export const Error: Story = {
  name: "State / Error",
  args: { "aria-invalid": true, defaultValue: "잘못된 내용" },
  parameters: {
    docs: {
      description: {
        story: "오류 상태의 테두리는 `stroke-critical` → `palette-red-vivid` (#FF4242)를 사용합니다.",
      },
    },
  },
};

export const ShowCount: Story = {
  name: "Show Count (글자 수 표시)",
  args: { showCount: true, defaultValue: "입력 중인 텍스트" },
  parameters: {
    docs: {
      description: {
        story: "`showCount`: 글자 수 우측 표시. `maxLength` 없으면 현재 수만, 있으면 `현재/최대` 형식.",
      },
    },
  },
};

export const ShowCountWithMax: Story = {
  name: "Show Count + maxLength",
  args: { showCount: true, maxLength: 100, defaultValue: "최대 100자까지 입력할 수 있습니다." },
  parameters: {
    docs: {
      description: {
        story: "`maxLength` 도달 시 카운트 색상이 `text-fg-warning-contrast`로 전환됩니다.",
      },
    },
  },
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
