import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Spinner } from "./spinner";

const meta: Meta<typeof Spinner> = {
  title: "UI/Spinner", component: Spinner, tags: ["autodocs"],
};
export default meta;
type Story = StoryObj<typeof Spinner>;
export const Default: Story = {};
export const Size20: Story = { args: { className: "size-5" } };
export const InheritedForeground: Story = {
  render: () => <div className="bg-bg-brand-solid text-fg-on-brand-solid p-4 rounded-lg"><Spinner /></div>,
};
