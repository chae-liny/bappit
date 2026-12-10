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
        { name: "muted",   value: "#F7F6F4" },
        { name: "primary", value: "#363028" },
      ],
    },
    layout: "centered",
  },
};

export default preview;
