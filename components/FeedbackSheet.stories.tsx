import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn, expect, mocked, screen, userEvent } from "storybook/test";
import { trackMixpanelOnly } from "@/lib/analytics";
import { FeedbackSheet } from "./FeedbackSheet";

const meta: Meta<typeof FeedbackSheet> = {
  component: FeedbackSheet,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: { open: true, onOpenChange: fn() },
  beforeEach() {
    mocked(trackMixpanelOnly).mockResolvedValue(undefined);
  },
};

export default meta;
type Story = StoryObj<typeof FeedbackSheet>;

/** 입력 전: 보내기 비활성 */
export const Default: Story = {
  play: async () => {
    await expect(await screen.findByRole("button", { name: "보내기" })).toBeDisabled();
  },
};

/** 입력 후: 보내기 활성 (전송은 네트워크를 타므로 누르지 않는다) */
export const Typed: Story = {
  name: "입력 후",
  play: async () => {
    await userEvent.type(await screen.findByRole("textbox", { name: "서비스 의견" }), "글씨가 조금 더 컸으면 좋겠어요");
    await expect(screen.getByRole("button", { name: "보내기" })).toBeEnabled();
  },
};
