import type { Preview } from "@storybook/nextjs-vite";
import "../app/globals.css";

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
