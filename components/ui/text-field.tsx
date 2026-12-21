import * as React from "react"
import { cn } from "cn"

function TextField({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="text-field"
      className={cn(
      "h-9 w-full min-w-0 rounded-lg border border-stroke-neutral-muted bg-bg-layer-default px-3 py-1 text-base transition-colors outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-fg-neutral-primary placeholder:text-fg-neutral-tertiary focus-visible:border-stroke-brand-weak focus-visible:ring-[4px] focus-visible:ring-bg-brand-weak disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-bg-neutral-muted aria-invalid:border-stroke-neutral-muted md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { TextField }
