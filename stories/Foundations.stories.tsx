import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { ColorPalette, TypographyScale, RadiusScale, SpacingScale } from "./FoundationsComponents";

const meta: Meta = {
  title: "Foundations/Overview",
  parameters: { layout: "padded" },
};
export default meta;
type Story = StoryObj;

export const Colors: Story = {
  name: "Colors",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Colors</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
        {"--ds-*"} CSS 변수 → shadcn 의미론적 변수 → Tailwind 유틸리티
      </p>
      <ColorPalette />
    </div>
  ),
};

export const Typography: Story = {
  name: "Typography",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Typography</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
        Pretendard Variable 기반 타입 스케일
      </p>
      <TypographyScale />
    </div>
  ),
};

export const BorderRadius: Story = {
  name: "Border Radius",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Border Radius</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
        7개 토큰: rounded-none / xs / sm / md / lg / xl / full
      </p>
      <RadiusScale />
    </div>
  ),
};

export const Spacing: Story = {
  name: "Spacing",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Spacing</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
        Tailwind 기본 스케일 + page-x / bottom-bar 커스텀 토큰
      </p>
      <SpacingScale />
    </div>
  ),
};
