const textColors = [
  { name: "primary-text",      token: "--ds-primary-text",      hex: "#111111",  util: "text-primary-text",   note: "타이틀·강조 텍스트" },
  { name: "secondary-text",    token: "--ds-secondary-text",    hex: "#555555",  util: "text-secondary-text", note: "설명·보조 텍스트" },
];

const colors = [
  { name: "primary",           token: "--ds-primary",           hex: "#363028",                       util: "bg-primary" },
  { name: "primary-fg",        token: "--ds-primary-fg",        hex: "#FAFAF8",                       util: "bg-primary-foreground" },
  { name: "foreground",        token: "--ds-foreground",        hex: "#1E1A14",                       util: "text-foreground" },
  { name: "background",        token: "--ds-background",        hex: "#FFFFFF",                       util: "bg-background" },
  { name: "muted",             token: "--ds-muted",             hex: "#F7F6F4",                       util: "bg-muted" },
  { name: "surface",           token: "--ds-surface",           hex: "#EDEAE7",                       util: "bg-surface" },
  { name: "muted-foreground",  token: "--ds-muted-foreground",  hex: "#726558",                       util: "text-muted-foreground" },
  { name: "danger",            token: "--ds-danger",            hex: "oklch(0.577 0.245 27.325)",     util: "bg-destructive" },
  { name: "danger-fg",         token: "--ds-danger-fg",         hex: "#FAFAF8",                       util: "text-destructive-foreground" },
];

const typography = [
  { name: "heading-1",      cls: "type-heading-1",      weight: 700, size: "24px", sample: "저장한 레시피, 내게 딱 맞게." },
  { name: "heading-2",      cls: "type-heading-2",      weight: 600, size: "20px", sample: "레시피 분석 결과" },
  { name: "heading-3",      cls: "type-heading-3",      weight: 600, size: "16px", sample: "재료 목록" },
  { name: "body-1",         cls: "type-body-1",         weight: 400, size: "16px", sample: "두부 100g, 애호박 1/2개를 준비합니다." },
  { name: "body-2",         cls: "type-body-2",         weight: 400, size: "14px", sample: "재료를 손질하고 적당한 크기로 자릅니다." },
  { name: "label",          cls: "type-label",          weight: 600, size: "14px", sample: "없어요 · 못 먹어요" },
  { name: "caption",        cls: "type-caption",        weight: 400, size: "12px", sample: "출처: 밥핏 레시피 데이터베이스" },
  { name: "caption-strong", cls: "type-caption-strong", weight: 600, size: "12px", sample: "JPEG · PNG · WebP · 최대 5MB" },
];

const radii = [
  { name: "none",  value: "0px",    token: "rounded-none" },
  { name: "xs",    value: "4px",    token: "rounded-xs"   },
  { name: "sm",    value: "8px",    token: "rounded-sm"   },
  { name: "md",    value: "12px",   token: "rounded-md"   },
  { name: "lg",    value: "16px",   token: "rounded-lg"   },
  { name: "xl",    value: "24px",   token: "rounded-xl"   },
  { name: "full",  value: "9999px", token: "rounded-full" },
];

const spacings = [
  { name: "xs",          value: "4px",   token: "gap-1 / p-1"           },
  { name: "sm",          value: "8px",   token: "gap-2 / p-2"           },
  { name: "md",          value: "16px",  token: "gap-4 / p-4"           },
  { name: "lg",          value: "24px",  token: "gap-6 / p-6"           },
  { name: "xl",          value: "32px",  token: "gap-8 / p-8"           },
  { name: "page-x",      value: "20px",  token: "px-page-x"             },
  { name: "bottom-bar",  value: "72px",  token: "pb-bottom-bar"         },
  { name: "content-max", value: "448px", token: "max-w-[448px]"         },
];

export function ColorPalette() {
  return (
    <div style={{ margin: "24px 0" }}>
      {/* 텍스트 전용 색상 */}
      <div style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#333", marginBottom: 4 }}>텍스트 · 아이콘 전용</div>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 12 }}>버튼·배경과 무관하게 텍스트 계층에만 사용</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
          {textColors.map(({ name, token, hex, util, note }) => (
            <div key={name} style={{ borderRadius: 8, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,.1)" }}>
              <div style={{ background: "var(" + token + ")", height: 64, borderRadius: "8px 8px 0 0", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ color: "#fff", fontSize: 13, fontWeight: 600 }}>{note}</span>
              </div>
              <div style={{ padding: "10px 12px", background: "#fff" }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{name}</div>
                <div style={{ fontSize: 11, color: "#888", marginTop: 2 }}>{token}</div>
                <div style={{ fontSize: 11, color: "#aaa", marginTop: 1, fontFamily: "monospace" }}>{hex}</div>
                <div style={{ fontSize: 11, color: "#6366f1", marginTop: 2, fontFamily: "monospace" }}>{util}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 브랜드 / UI 색상 */}
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#333", marginBottom: 12 }}>브랜드 · UI 색상</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
          {colors.map(({ name, token, hex, util }) => (
            <div key={name} style={{ borderRadius: 8, overflow: "hidden", boxShadow: "0 1px 3px rgba(0,0,0,.1)" }}>
              <div style={{ background: "var(" + token + ")", height: 80, border: "1px solid rgba(0,0,0,.08)", borderRadius: "8px 8px 0 0" }} />
              <div style={{ padding: "10px 12px", background: "#fff" }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{name}</div>
                <div style={{ fontSize: 11, color: "#888", marginTop: 2 }}>{token}</div>
                <div style={{ fontSize: 11, color: "#aaa", marginTop: 1, fontFamily: "monospace" }}>{hex}</div>
                <div style={{ fontSize: 11, color: "#6366f1", marginTop: 2, fontFamily: "monospace" }}>{util}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TypographyScale() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, margin: "24px 0" }}>
      {typography.map(({ name, cls, weight, size, sample }) => (
        <div key={name} style={{ display: "flex", alignItems: "baseline", gap: 24, padding: "12px 16px", border: "1px solid #e5e5e5", borderRadius: 8 }}>
          <div style={{ width: 130, flexShrink: 0 }}>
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
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, margin: "24px 0", alignItems: "flex-end" }}>
      {radii.map(({ name, value, token }) => (
        <div key={name} style={{ textAlign: "center" }}>
          <div style={{ width: 64, height: 64, background: "var(--ds-primary)", borderRadius: value, margin: "0 auto 8px" }} />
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
    <div style={{ display: "flex", flexDirection: "column", gap: 8, margin: "24px 0" }}>
      {spacings.map(({ name, value, token }) => (
        <div key={name} style={{ display: "flex", alignItems: "center", gap: 16, padding: "8px 0", borderBottom: "1px solid #f0f0f0" }}>
          <div style={{ width: 100, fontSize: 12, fontWeight: 600, color: "#333", fontFamily: "monospace" }}>{name}</div>
          <div style={{ background: "var(--ds-primary)", height: 20, opacity: 0.6, borderRadius: 2, width: "min(" + value + ", 200px)" }} />
          <div style={{ display: "flex", gap: 12 }}>
            <span style={{ fontSize: 11, color: "#888", fontFamily: "monospace" }}>{value}</span>
            <span style={{ fontSize: 11, color: "#6366f1", fontFamily: "monospace" }}>{token}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
