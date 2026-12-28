import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import {
  AtomicPaletteSection,
  SemanticTokensSection,
  TypographyScale,
  RadiusScale,
  SpacingScale,
  ShadowScale,
  IconScale,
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
        {" "}· Gray (00–900), Red / Amber / Green / Blue (100–900), Red vivid (#FF4242)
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
        9개 토큰: <code>rounded-none / xs / sm / sm-plus / md / lg / xl / 2xl / full</code>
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

export const Icons: Story = {
  name: "Icons",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Icons</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 24 }}>
        Lucide React 전용 · 3단계 사이즈 토큰 — S 16px · M 20px · L 24px
      </p>
      <IconScale />
    </div>
  ),
};

export const Shadow: Story = {
  name: "Shadow",
  render: () => (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Shadow Foundation</h2>
      <p style={{ fontSize: 13, color: "#888", marginBottom: 24 }}>
        4개 토큰: <code>shadow-bottom</code> · <code>shadow-recipe-card</code> · <code>shadow-floating</code> · <code>shadow-overlay</code>
        {" "}· 기반 색상: <code>palette-gray-900</code> (#000000)
      </p>
      <ShadowScale />
    </div>
  ),
};

export const RecipeCardDividers: Story = {
  name: "Recipe Card / Dividers",
  render: () => (
    <div className="max-w-sm rounded-xl overflow-hidden bg-bg-layer-default shadow-recipe-card">
      <div className="p-6 border-b border-stroke-neutral-muted type-label">레시피 헤더</div>
      <div className="px-6 py-5 border-b border-stroke-neutral-muted type-label">재료</div>
      <div className="px-6 py-5 border-b border-stroke-neutral-muted type-label">조리 방법</div>
      <div className="px-6 py-5 border-b border-stroke-neutral-muted type-label">팁</div>
      <div className="px-6 py-4 type-caption text-fg-neutral-secondary">출처 · bappit</div>
    </div>
  ),
};
