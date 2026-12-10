import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import AnalyzingPage from "./AnalyzingPage";

const meta: Meta<typeof AnalyzingPage> = {
  title: "Screens/AnalyzingPage",
  component: AnalyzingPage,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    nextjs: { appDirectory: true },
  },
};

export default meta;
type Story = StoryObj<typeof AnalyzingPage>;

export const Default: Story = {
  args: { recipeId: "preview-id" },
};
