import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Badge } from "./badge";

const meta: Meta<typeof Badge> = {
  title: "UI/Badge",
  component: Badge,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: [
        "default", "secondary", "destructive", "outline", "ghost", "link",
        "essential", "replacement_needed", "substitute", "optional", "uncertain", "method_change",
      ],
    },
  },
  args: { children: "뱃지", variant: "default" },
};

export default meta;
type Story = StoryObj<typeof Badge>;

// ── Brand Variants ──────────────────────────────────
export const Default: Story = {};

export const Secondary: Story = {
  args: { variant: "secondary", children: "Secondary" },
};

export const Destructive: Story = {
  name: "Status / Error",
  args: { variant: "destructive", children: "삭제됨" },
};

export const Outline: Story = {
  args: { variant: "outline", children: "Outline" },
};

// ── Verdict Variants (Semantic) ──────────────────────────────────
export const Essential: Story = {
  name: "Verdict / Essential",
  args: { variant: "essential", children: "필수 재료" },
};

export const ReplacementNeeded: Story = {
  name: "Verdict / Replacement Needed",
  args: { variant: "replacement_needed", children: "대체재 필요" },
};

export const Substitute: Story = {
  name: "Verdict / Substitute",
  args: { variant: "substitute", children: "대체 가능" },
};

export const Optional: Story = {
  name: "Verdict / Optional",
  args: { variant: "optional", children: "없어도 무방" },
};

export const Uncertain: Story = {
  name: "Verdict / Uncertain",
  args: { variant: "uncertain", children: "판단 불가" },
};

export const MethodChange: Story = {
  name: "Verdict / Method Change",
  args: { variant: "method_change", children: "조리법 변경" },
};

// ── All Verdict Badges ──────────────────────────────────
export const AllVerdicts: Story = {
  name: "Verdict / All",
  render: () => (
    <div className="flex flex-wrap gap-2 p-4">
      <Badge variant="essential">필수 재료</Badge>
      <Badge variant="replacement_needed">대체재 필요</Badge>
      <Badge variant="substitute">대체 가능</Badge>
      <Badge variant="optional">없어도 무방</Badge>
      <Badge variant="uncertain">판단 불가</Badge>
      <Badge variant="method_change">조리법 변경</Badge>
    </div>
  ),
};
