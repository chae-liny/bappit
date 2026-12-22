import { semanticColorRoles, type TokenProperty } from "@/lib/semantic-colors";

const PROPERTY_LABELS: Record<TokenProperty, { label: string; description: string }> = {
  Foreground: { label: "Foreground", description: "텍스트 및 아이콘" },
  Background: { label: "Background", description: "배경 및 표면" },
  Stroke:     { label: "Stroke",     description: "테두리 및 구분선" },
  Interaction:{ label: "Interaction",description: "상호작용 상태" },
};

const PROPERTY_ORDER: TokenProperty[] = ["Foreground", "Background", "Stroke", "Interaction"];

export function SemanticColors() {
  return (
    <div className="space-y-10">
      {semanticColorRoles.map(({ role, categoryDescription, tokens }) => (
        <section key={role} className="space-y-4">
          {/* Category header */}
          <div className="pb-3 border-b border-stroke-neutral-muted">
            <h3 className="type-heading-3">{role}</h3>
            <p className="type-body-2 text-fg-neutral-secondary mt-1">{categoryDescription}</p>
          </div>

          {/* Property groups */}
          {PROPERTY_ORDER.map((property) => {
            const group = tokens.filter((t) => t.property === property);
            if (group.length === 0) return null;
            const { label, description } = PROPERTY_LABELS[property];
            return (
              <div key={property} className="space-y-3">
                <h4 className="type-label">
                  {label}{" "}
                  <span className="type-caption text-fg-neutral-secondary font-normal">· {description}</span>
                </h4>
                <div className="space-y-3">
                  {group.map(({ name, ref, hex, utility, description: desc, usage }) => (
                    <div key={name} className="flex items-start gap-3 rounded-lg p-3 bg-bg-neutral-muted">
                      <div
                        className="size-10 shrink-0 rounded-md border border-stroke-neutral-muted mt-0.5"
                        style={{ backgroundColor: `var(--${name})` }}
                      />
                      <div className="min-w-0 space-y-0.5">
                        {/* Token name */}
                        <p className="type-label font-mono break-words">{name}</p>
                        {/* Atomic ref + HEX */}
                        <p className="type-caption text-fg-neutral-secondary">
                          {ref} · {hex}
                        </p>
                        {/* 사용 기준 */}
                        <p className="type-body-2 text-fg-neutral-primary">{desc}</p>
                        {/* Tailwind utility */}
                        <p className="type-caption text-fg-neutral-tertiary">
                          <code className="font-mono">{utility}</code>
                        </p>
                        {/* 사용 예시 */}
                        <p className="type-caption text-fg-neutral-secondary">
                          사용 예시 · {usage}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
