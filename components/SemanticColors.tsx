import { colorNaming, semanticColorRoles } from "@/lib/semantic-colors";

const properties = [
  { name: "Foreground", description: "텍스트 및 아이콘" },
  { name: "Background", description: "배경 및 표면" },
  { name: "Stroke", description: "테두리 및 구분선" },
] as const;

export function SemanticColors() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <code className="type-label font-mono">{"{property}-{role}-{variant}-{state}"}</code>
        <dl className="space-y-1">
          {colorNaming.map(([name, description]) => (
            <div key={name} className="type-body-2">
              <dt className="inline font-semibold">{name}</dt>{" "}
              <dd className="inline text-fg-neutral-secondary">{description}</dd>
            </div>
          ))}
        </dl>
      </div>
      {semanticColorRoles.map(({ role, tokens }) => (
        <section key={role} className="space-y-5">
          <h3 className="type-heading-3">{role}</h3>
          {properties.map(({ name: property, description }) => {
            const group = tokens.filter((token) => token.property === property);
            if (group.length === 0) return null;

            return (
              <div key={property} className="space-y-2">
                <h4 className="type-label">
                  {property} <span className="type-caption text-fg-neutral-secondary">· {description}</span>
                </h4>
                {group.map(({ name, ref, hex, utility, usage }) => (
                  <div key={name} className="flex items-center gap-3">
                    <div className="size-8 shrink-0 rounded border border-stroke-neutral-muted" style={{ backgroundColor: `var(--${name})` }} />
                    <div className="min-w-0">
                      <p className="type-label break-words font-mono">{name}</p>
                      <p className="type-caption text-fg-neutral-secondary">{ref} · {hex}</p>
                      <p className="type-caption text-fg-neutral-secondary"><code>{utility}</code> · {usage}</p>
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
