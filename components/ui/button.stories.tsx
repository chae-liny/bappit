import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { SearchIcon } from "lucide-react";
import { Button } from "./button";

const meta: Meta<typeof Button> = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "brand", "secondary", "outline", "ghost", "destructive", "link"],
    },
    size: {
      control: "select",
      options: ["md", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"],
    },
    disabled: { control: "boolean" },
  },
  args: {
    children: "버튼",
    variant: "default",
    size: "md",
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

// ── Variants ──────────────────────────────────
export const Default: Story = {};

export const Brand: Story = {
  args: { variant: "brand", children: "레시피 분석하기" },
};

export const Secondary: Story = {
  args: { variant: "secondary", children: "기존 레시피대로 정리하기" },
};

export const Outline: Story = {
  args: { variant: "outline", children: "취소" },
  parameters: {
    docs: {
      description: {
        story: "흰 배경(`bg-layer-default`) + 연한 회색 테두리(`stroke-neutral-muted`). 카드·오버레이 위에 얹히는 보조 액션에 사용합니다.",
      },
    },
  },
};

export const Ghost: Story = {
  args: { variant: "ghost", children: "취소" },
};

export const Destructive: Story = {
  args: { variant: "destructive", children: "삭제" },
};

export const Link: Story = {
  args: { variant: "link", children: "자세히 보기" },
};

// ── Sizes ──────────────────────────────────
export const SizeXS: Story = {
  name: "Size / XS",
  args: { size: "xs", children: "XS" },
};

export const SizeSM: Story = {
  name: "Size / SM",
  args: { size: "sm", children: "Small" },
};

export const SizeMD: Story = {
  name: "Size / MD",
  args: { size: "md", children: "Medium" },
};

export const SizeLG: Story = {
  name: "Size / LG",
  args: { size: "lg", children: "Large" },
};

// ── States ──────────────────────────────────
export const Disabled: Story = {
  args: { disabled: true, children: "비활성" },
};

export const Loading: Story = {
  args: {
    variant: "brand",
    size: "lg",
    className: "w-full",
    loading: true,
    loadingText: "정리 중…",
    children: "내 재료에 맞춰 정리하기",
  },
};

// ── Icon Buttons ──────────────────────────────────
export const IconButton: Story = {
  name: "Icon / Default",
  args: {
    size: "icon",
    variant: "ghost",
    children: <SearchIcon />,
  },
};

// ── All Variants ──────────────────────────────────
export const AllVariants: Story = {
  name: "All Variants",
  render: () => (
    <div className="flex flex-wrap gap-3 p-4">
      {(["default", "brand", "secondary", "outline", "ghost", "destructive", "link"] as const).map(
        (variant) => (
          <Button key={variant} variant={variant}>
            {variant}
          </Button>
        )
      )}
    </div>
  ),
};

// ── All Sizes (위계 비교) ──────────────────────────────────
export const AllSizes: Story = {
  name: "All Sizes",
  render: () => (
    <div className="flex flex-col gap-6 p-4">
      <div className="flex items-end gap-3">
        {(["xs", "sm", "md", "lg"] as const).map((size) => (
          <div key={size} className="flex flex-col items-center gap-1">
            <Button variant="brand" size={size}>
              {size}
            </Button>
            <span className="text-xs text-fg-neutral-tertiary">
              {size === "xs" ? "28px" : size === "sm" ? "32px" : size === "md" ? "40px" : "48px"}
            </span>
            <span className="text-xs text-fg-neutral-tertiary">
              {size === "xs" ? "rounded-sm" : size === "sm" ? "rounded-sm" : size === "md" ? "rounded-md" : "rounded-lg"}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-end gap-3">
        {(["xs", "sm", "md", "lg"] as const).map((size) => (
          <Button key={size} variant="secondary" size={size}>
            {size}
          </Button>
        ))}
      </div>
    </div>
  ),
};

export const Saving: Story = {
  args: { ...Loading.args, loadingText: "이미지 저장 중…", children: "이미지 저장하기" },
};
