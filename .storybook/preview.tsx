import type { Preview } from "@storybook/nextjs-vite";
import { sb } from "storybook/test";
import "../app/globals.css";

// 스토리에서 분석 이벤트를 실제로 보내지 않도록 스파이로 감싼다
sb.mock(import("../lib/analytics.ts"), { spy: true });

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    backgrounds: {
      default: "white",
      values: [
        { name: "white",   value: "#FFFFFF" },
        { name: "muted",   value: "#F5F5F5" },
        { name: "surface", value: "#E5E5E5" },
        { name: "brand",   value: "#171717" },
      ],
    },
    layout: "centered",
  },
};

export default preview;
