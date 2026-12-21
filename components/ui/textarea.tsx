import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
      "flex field-sizing-content min-h-16 w-full resize-none rounded-lg border border-stroke-neutral-muted bg-bg-layer-default px-3 py-3 text-base transition-colors outline-none placeholder:text-fg-neutral-subtle focus:border-stroke-brand-weak focus:ring-[4px] focus:ring-bg-brand-weak disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-bg-neutral-muted aria-invalid:border-stroke-critical aria-invalid:focus:border-stroke-critical md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
