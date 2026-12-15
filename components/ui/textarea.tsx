import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
      "flex field-sizing-content min-h-16 w-full resize-none rounded-lg border border-stroke-neutral-weak bg-bg-neutral-weak/30 px-3 py-3 text-base transition-colors outline-none placeholder:text-fg-neutral-subtle focus-visible:border-stroke-focus-ring focus-visible:ring-[3px] focus-visible:ring-stroke-focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-stroke-neutral-weak md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
