import { useEffect } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { toast } from "sonner";
import { Toaster } from "./sonner";

const meta: Meta<typeof Toaster> = {
  title: "UI/Toast", component: Toaster, parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj<typeof Toaster>;

function LoadingToast() {
  useEffect(() => {
    const id = toast.loading("레시피를 읽고 있어요.");
    return () => { toast.dismiss(id); };
  }, []);
  return <Toaster />;
}
export const Loading: Story = { render: () => <LoadingToast /> };
