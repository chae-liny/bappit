import { SemanticColors } from "@/components/SemanticColors";
import { pastelPalette } from "@/lib/color-palette";
import { ChevronRight, Download, ArrowLeftRight, X, ChevronLeft, Plus } from "lucide-react";

/* ───────────────────────────────────────────────────────────────
 * Foundations display helpers — Storybook 전용, 프로덕션 빌드 제외
 * globals.css가 preview.tsx를 통해 로드되므로 --palette-* / --fg-* 등
 * 모든 CSS 변수를 그대로 참조할 수 있음
 * ─────────────────────────────────────────────────────────────── */

// ═══ Atomic Palette Data ═══════════════════════════════════════

type PaletteStop = { step: string; hex: string; isNew?: boolean };

const gray: PaletteStop[] = [
  { step: "00",  hex: "#FFFFFF" },
  { step: "100", hex: "#F5F5F5", isNew: true },
  { step: "200", hex: "#EDEDED", isNew: true },
  { step: "300", hex: "#D9D9D9", isNew: true },
  { step: "400", hex: "#ABABAB", isNew: true },
  { step: "500", hex: "#777777" },
  { step: "600", hex: "#5D5D5D" },
  { step: "700", hex: "#454545", isNew: true },
  { step: "800", hex: "#202020" },
  { step: "900", hex: "#000000" },
];


const { red, amber, green, blue } = pastelPalette;

// ═══ Typography ════════════════════════════════════════════════

const typography = [
  { name: "title-1",        cls: "type-title-1",        weight: 700, size: "24px", sample: "저장한 레시피, 내게 딱 맞게." },
  { name: "heading-1",      cls: "type-heading-1",      weight: 700, size: "20px", sample: "레시피 분석 결과" },
  { name: "heading-2",      cls: "type-heading-2",      weight: 600, size: "18px", sample: "재료 선택" },
  { name: "heading-3",      cls: "type-heading-3",      weight: 600, size: "16px", sample: "재료 목록" },
  { name: "body-1",         cls: "type-body-1",         weight: 400, size: "16px", sample: "두부 100g, 애호박 1/2개를 준비합니다." },
  { name: "body-2",         cls: "type-body-2",         weight: 400, size: "14px", sample: "재료를 손질하고 적당한 크기로 자릅니다." },
  { name: "label",          cls: "type-label",          weight: 600, size: "14px", sample: "없어요 · 못 먹어요" },
  { name: "caption",        cls: "type-caption",        weight: 400, size: "12px", sample: "출처: 밥핏 레시피 데이터베이스" },
  { name: "caption-strong", cls: "type-caption-strong", weight: 600, size: "12px", sample: "JPEG · PNG · WebP · 최대 5MB" },
];

// ═══ Radius ════════════════════════════════════════════════════

const radii = [
  { name: "none",  value: "0px",    token: "rounded-none" },
  { name: "xs",    value: "4px",    token: "rounded-xs"   },
  { name: "sm",    value: "8px",    token: "rounded-sm"   },
  { name: "sm-plus", value: "10px",  token: "rounded-sm-plus" },
  { name: "md",    value: "12px",   token: "rounded-md"   },
  { name: "lg",    value: "16px",   token: "rounded-lg"   },
  { name: "xl",    value: "24px",   token: "rounded-xl"   },
  { name: "2xl",   value: "32px",   token: "rounded-2xl"  },
  { name: "full",  value: "9999px", token: "rounded-full" },
];

// ═══ Spacing ═══════════════════════════════════════════════════

const spacings = [
  { name: "xs",          value: "4px",   token: "gap-1 / p-1"   },
  { name: "sm",          value: "8px",   token: "gap-2 / p-2"   },
  { name: "md",          value: "16px",  token: "gap-4 / p-4"   },
  { name: "lg",          value: "24px",  token: "gap-6 / p-6"   },
  { name: "xl",          value: "32px",  token: "gap-8 / p-8"   },
  { name: "page-x",      value: "20px",  token: "px-page-x"     },
  { name: "bottom-bar",  value: "72px",  token: "pb-bottom-bar" },
  { name: "content-max", value: "448px", token: "max-w-[448px]" },
];

// ═══ Helpers ═══════════════════════════════════════════════════

const S = {
  section:    { marginBottom: 32 } as React.CSSProperties,
  label:      { fontSize: 11, fontWeight: 700, color: "#888", textTransform: "uppercase" as const, letterSpacing: "0.08em", marginBottom: 12 },
  row:        { display: "flex", flexWrap: "wrap" as const, gap: 8, marginBottom: 8 },
  swatchBox:  { borderRadius: 8, overflow: "hidden" as const, boxShadow: "0 1px 3px rgba(0,0,0,.12)", minWidth: 120 },
  swatchRect: (hex: string) => ({ background: hex, height: 48, borderTop: "none" }),
  swatchMeta: { padding: "8px 10px", background: "#FAFAFA", borderTop: "1px solid #F0F0F0" },
  tokenName:  { fontSize: 12, fontWeight: 600, color: "#1a1a1a" },
  tokenMono:  { fontSize: 10, fontFamily: "monospace", color: "#888", marginTop: 2 },
  tokenUsage: { fontSize: 10, color: "#aaa", marginTop: 2 },
  newBadge:   { fontSize: 9, fontWeight: 700, background: "#E0F2FE", color: "#0369a1", borderRadius: 3, padding: "1px 4px", marginLeft: 4 },
  divider:    { margin: "24px 0", borderTop: "1px solid #F0F0F0" } as React.CSSProperties,
};

import React from "react";

function PaletteFamily({ name, stops }: { name: string; stops: PaletteStop[] }) {
  return (
    <div style={S.section}>
      <div style={S.label}>{name}</div>
      <div style={S.row}>
        {stops.map(({ step, hex, isNew }) => (
          <div key={step} style={S.swatchBox}>
            <div style={{ ...S.swatchRect(`var(--palette-${name.toLowerCase()}-${step})`), border: hex === "#FFFFFF" ? "1px solid #E5E5E5" : "none" }} />
            <div style={S.swatchMeta}>
              <div style={{ display: "flex", alignItems: "center" }}>
                <span style={S.tokenName}>{name.toLowerCase()}-{step}</span>
                {isNew && <span style={S.newBadge}>new</span>}
              </div>
              <div style={S.tokenMono}>{hex}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══ Exports ═══════════════════════════════════════════════════

export function AtomicPaletteSection() {
  return (
    <div style={{ padding: "16px 0" }}>
      <PaletteFamily name="Gray"  stops={gray}  />
      <hr style={S.divider} />
      <PaletteFamily name="Red"   stops={red}   />
      <hr style={S.divider} />
      <PaletteFamily name="Amber" stops={amber} />
      <hr style={S.divider} />
      <PaletteFamily name="Green" stops={green} />
      <hr style={S.divider} />
      <PaletteFamily name="Blue"  stops={blue}  />
    </div>
  );
}

export const SemanticTokensSection = SemanticColors;

export function TypographyScale() {
  return (
    <div style={{ display: "flex", flexDirection: "column" as const, gap: 16, padding: "16px 0" }}>
      {typography.map(({ name, cls, weight, size, sample }) => (
        <div key={name} style={{ display: "flex", alignItems: "baseline", gap: 24, padding: "12px 16px", border: "1px solid #E5E5E5", borderRadius: 8 }}>
          <div style={{ width: 140, flexShrink: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#333" }}>{name}</div>
            <div style={{ fontSize: 11, color: "#999", marginTop: 2 }}>{weight} / {size}</div>
            <div style={{ fontSize: 10, color: "#6366f1", marginTop: 2, fontFamily: "monospace" }}>.{cls}</div>
          </div>
          <div className={cls}>{sample}</div>
        </div>
      ))}
    </div>
  );
}

export function RadiusScale() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap" as const, gap: 16, padding: "16px 0", alignItems: "flex-end" }}>
      {radii.map(({ name, value, token }) => (
        <div key={name} style={{ textAlign: "center" as const }}>
          <div style={{ width: 64, height: 64, background: "var(--bg-brand-solid)", borderRadius: value, margin: "0 auto 8px" }} />
          <div style={{ fontSize: 12, fontWeight: 600, color: "#333" }}>{name}</div>
          <div style={{ fontSize: 11, color: "#999", fontFamily: "monospace" }}>{value}</div>
          <div style={{ fontSize: 10, color: "#bbb", fontFamily: "monospace" }}>{token}</div>
        </div>
      ))}
    </div>
  );
}

export function SpacingScale() {
  return (
    <div style={{ display: "flex", flexDirection: "column" as const, gap: 8, padding: "16px 0" }}>
      {spacings.map(({ name, value, token }) => (
        <div key={name} style={{ display: "flex", alignItems: "center", gap: 16, padding: "8px 0", borderBottom: "1px solid #F0F0F0" }}>
          <div style={{ width: 110, fontSize: 12, fontWeight: 600, color: "#333", fontFamily: "monospace" }}>{name}</div>
          <div style={{ background: "var(--bg-brand-solid)", height: 20, opacity: 0.7, borderRadius: 2, width: `min(${value}, 200px)` }} />
          <div style={{ display: "flex", gap: 12 }}>
            <span style={{ fontSize: 11, color: "#888", fontFamily: "monospace" }}>{value}</span>
            <span style={{ fontSize: 11, color: "#6366f1", fontFamily: "monospace" }}>{token}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const shadows = [
  {
    name: "shadow-bottom",
    cssVar: "--shadow-bottom",
    x: 0, y: -4, blur: 16, spread: 0, opacity: "8%",
    usage: "재료 확인·레시피 카드·텍스트 입력의 하단 고정 CTA 컨테이너. 상단 Stroke 대신 적용.",
    value: "var(--shadow-bottom)",
  },
  {
    name: "shadow-recipe-card",
    cssVar: "--shadow-recipe-card",
    x: 0, y: 2, blur: 12, spread: 0, opacity: "10%",
    usage: "흰색 화면 위 레시피 카드",
    value: "var(--shadow-recipe-card)",
  },
  {
    name: "shadow-floating",
    cssVar: "--shadow-floating",
    x: 0, y: 4, blur: 16, spread: 0, opacity: "12%",
    usage: "토스트 및 플로팅 요소",
    value: "0 4px 16px 0 rgba(0,0,0,0.12)",
  },
  {
    name: "shadow-overlay",
    cssVar: "--shadow-overlay",
    x: 0, y: 8, blur: 32, spread: 0, opacity: "16%",
    usage: "모달 및 다이얼로그",
    value: "0 8px 32px 0 rgba(0,0,0,0.16)",
  },
];

const iconSizes = [
  {
    name: "S",
    px: "16px",
    cls: "w-4 h-4",
    usage: "인라인 아이콘, 보조 액션, 버튼 내부 기본",
    icons: [ChevronRight, Download, ArrowLeftRight, X],
    labels: ["ChevronRight", "Download", "ArrowLeftRight", "X"],
  },
  {
    name: "M",
    px: "20px",
    cls: "w-5 h-5",
    usage: "강조 액션, 네비게이션, SelectionButtonGroup",
    icons: [ChevronLeft, ChevronRight, X],
    labels: ["ChevronLeft", "ChevronRight", "X"],
  },
  {
    name: "L",
    px: "24px",
    cls: "w-6 h-6",
    usage: "주요 CTA 내부, 전체화면 로딩 스피너",
    icons: [Plus],
    labels: ["Plus"],
  },
];

export function IconScale() {
  return (
    <div style={{ display: "flex", flexDirection: "column" as const, gap: 12, padding: "16px 0" }}>
      {iconSizes.map(({ name, px, cls, usage, icons, labels }) => (
        <div key={name} style={{ display: "flex", alignItems: "center", gap: 24, padding: "16px", background: "#F5F5F5", borderRadius: 12 }}>
          <div style={{ width: 40, textAlign: "center" as const, flexShrink: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#202020" }}>{name}</div>
            <div style={{ fontSize: 11, color: "#888", fontFamily: "monospace" }}>{px}</div>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexShrink: 0 }}>
            {icons.map((Icon, i) => (
              <div key={labels[i]} style={{ display: "flex", flexDirection: "column" as const, alignItems: "center", gap: 4 }}>
                <div style={{ width: 36, height: 36, background: "#FFFFFF", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Icon style={{ width: px, height: px, color: "#202020" }} strokeWidth={2} />
                </div>
                <div style={{ fontSize: 9, color: "#ABABAB", fontFamily: "monospace" }}>{labels[i]}</div>
              </div>
            ))}
          </div>
          <div style={{ flex: 1, borderLeft: "1px solid #E5E5E5", paddingLeft: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#333", fontFamily: "monospace", marginBottom: 4 }}>{cls}</div>
            <div style={{ fontSize: 11, color: "#777" }}>{usage}</div>
          </div>
        </div>
      ))}
      <div style={{ fontSize: 11, color: "#ABABAB", marginTop: 4 }}>
        색상: text-fg-neutral-primary (강조) · text-fg-neutral-secondary (보조) · text-fg-neutral-tertiary (낮은 중요도) &nbsp;·&nbsp; strokeWidth: 2 고정
      </div>
    </div>
  );
}

export function ShadowScale() {
  return (
    <div style={{ display: "flex", flexDirection: "column" as const, gap: 20, padding: "16px 0" }}>
      {shadows.map(({ name, cssVar, x, y, blur, spread, opacity, usage, value }) => (
        <div key={name} style={{ display: "flex", alignItems: "center", gap: 24, padding: "16px", background: "#F5F5F5", borderRadius: 12 }}>
          <div style={{ width: 72, height: 56, background: "#FFFFFF", borderRadius: 10, boxShadow: value, flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 600, fontFamily: "monospace", color: "#202020", marginBottom: 2 }}>{name}</div>
            <div style={{ fontSize: 11, fontFamily: "monospace", color: "#ABABAB", marginBottom: 6 }}>{cssVar}</div>
            <div style={{ display: "flex", flexWrap: "wrap" as const, gap: "2px 16px", marginBottom: 4 }}>
              {[`X: ${x}px`, `Y: ${y}px`, `Blur: ${blur}px`, `Spread: ${spread}px`, `Color: palette-gray-900 · ${opacity}`].map((s) => (
                <span key={s} style={{ fontSize: 11, color: "#555", fontFamily: "monospace" }}>{s}</span>
              ))}
            </div>
            <div style={{ fontSize: 11, color: "#777777" }}>{usage}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** @deprecated - use AtomicPaletteSection + SemanticTokensSection */
export function ColorPalette() {
  return (
    <div style={{ padding: "16px 0" }}>
      <p style={{ fontSize: 12, color: "#888", marginBottom: 24 }}>
        Primitive Token(--palette-*) → Semantic Token(--fg-*, --brand-*) → Tailwind 유틸리티
      </p>
      <SemanticTokensSection />
    </div>
  );
}
