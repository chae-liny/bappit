import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
      "flex field-sizing-content min-h-16 w-full resize-none rounded-lg border border-stroke-neutral-muted bg-bg-neutral-weak/30 px-3 py-3 text-base transition-colors outline-none placeholder:text-fg-neutral-subtle focus:border-2 focus:border-stroke-brand-solid focus:px-[11px] focus:py-[11px] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-stroke-critical aria-invalid:focus:border-stroke-critical md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
