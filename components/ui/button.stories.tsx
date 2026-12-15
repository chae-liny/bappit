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
      options: ["default", "brand", "outline", "secondary", "ghost", "destructive", "link"],
    },
    size: {
      control: "select",
      options: ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"],
    },
    disabled: { control: "boolean" },
  },
  args: {
    children: "버튼",
    variant: "default",
    size: "default",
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

export const Outline: Story = {
  args: { variant: "outline", children: "다른 레시피 보기" },
};

export const Secondary: Story = {
  args: { variant: "secondary", children: "저장하기" },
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
      {(["default", "brand", "outline", "secondary", "ghost", "destructive", "link"] as const).map(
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
        {(["xs", "sm", "default", "lg"] as const).map((size) => (
          <div key={size} className="flex flex-col items-center gap-1">
            <Button variant="brand" size={size}>
              {size === "default" ? "default" : size}
            </Button>
            <span className="text-xs text-fg-neutral-subtle">
              {size === "xs" ? "28px" : size === "sm" ? "40px" : size === "default" ? "44px" : "56px"}
            </span>
          </div>
        ))}
      </div>
      <div className="flex items-end gap-3">
        {(["xs", "sm", "default", "lg"] as const).map((size) => (
          <Button key={size} variant="outline" size={size}>
            {size === "default" ? "default" : size}
          </Button>
        ))}
      </div>
    </div>
  ),
};

export const Saving: Story = {
  args: { ...Loading.args, loadingText: "이미지 저장 중…", children: "이미지 저장하기" },
};
