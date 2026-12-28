import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn, expect, screen, userEvent } from "storybook/test";
import { OnboardingSheet } from "./OnboardingSheet";

const meta: Meta<typeof OnboardingSheet> = {
  component: OnboardingSheet,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    onStart: fn(),
    onDismiss: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof OnboardingSheet>;

/** 최초 홈 방문 시 노출되는 Floating Bottom Sheet. 좌우·하단 12px, 네 모서리 32px. */
export const Default: Story = {
  play: async ({ args }) => {
    const start = await screen.findByRole("button", { name: "시작하기" });
    await userEvent.click(start);
    await expect(args.onStart).toHaveBeenCalledTimes(1);
  },
};

/** 낮은 화면: 내용 영역만 스크롤되고 CTA는 항상 보인다. */
export const ShortViewport: Story = {
  name: "낮은 화면 (내부 스크롤)",
  parameters: { viewport: { defaultViewport: "mobile1" } },
  decorators: [
    (Story) => (
      <div style={{ height: 420 }}>
        <Story />
      </div>
    ),
  ],
};
