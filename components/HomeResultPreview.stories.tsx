import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { HomeResultPreview } from "./HomeResultPreview";

const meta: Meta<typeof HomeResultPreview> = {
  component: HomeResultPreview,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
};

export default meta;
type Story = StoryObj<typeof HomeResultPreview>;

/** 홈의 결과 미리보기 (원본 캡처 → 정리된 레시피) */
export const Default: Story = {};
