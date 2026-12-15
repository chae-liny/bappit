import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  AtomicPaletteSection,
  SemanticTokensSection,
  TypographyScale,
  RadiusScale,
  SpacingScale,
  ShadowScale,
} from "./FoundationsComponents";

const meta: Meta = {
  title: "Foundations/Overview",
  parameters: { layout: "padded" },
};
export default meta;
type Story = StoryObj;

export const AtomicPalette: Story = {
  name: "Colors / Atomic Palette",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Atomic Color Palette</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 24 }}>
        Primitive Token — <code>--palette-{"{family}-{step}"}</code>
        {" "}· Gray (00–900), Stone / Red / Amber / Green / Blue (100–900)
      </p>
      <AtomicPaletteSection />
    </div>
  ),
};

export const SemanticTokens: Story = {
  name: "Colors / Semantic Tokens",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Semantic Color Tokens</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 24 }}>
        Primitive Token → Semantic Token → Tailwind 유틸리티
        {" "}· Layer, Neutral, Brand, Positive, Warning, Critical, Informative
      </p>
      <SemanticTokensSection />
    </div>
  ),
};

export const Typography: Story = {
  name: "Typography",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Typography</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 24 }}>
        Pretendard Variable 기반 · 8단계 타입 스케일
      </p>
      <TypographyScale />
    </div>
  ),
};

export const BorderRadius: Story = {
  name: "Border Radius",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Border Radius</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 24 }}>
        7개 토큰: <code>rounded-none / xs / sm / md / lg / xl / full</code>
      </p>
      <RadiusScale />
    </div>
  ),
};

export const Spacing: Story = {
  name: "Spacing",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Spacing</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 24 }}>
        Tailwind 기본 스케일 + <code>px-page-x</code> · <code>pb-bottom-bar</code> 커스텀 토큰
      </p>
      <SpacingScale />
    </div>
  ),
};

export const Shadow: Story = {
  name: "Shadow",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Shadow Foundation</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 24 }}>
        3개 토큰: <code>shadow-bottom</code> · <code>shadow-floating</code> · <code>shadow-overlay</code>
        {" "}· 기반 색상: <code>palette-gray-900</code> (#000000)
      </p>
      <ShadowScale />
    </div>
  ),
};
