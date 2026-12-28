import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const badgeVariants = cva(
"group/badge type-caption-strong inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-sm border border-transparent px-2 py-0.5 whitespace-nowrap transition-all focus-visible:border-stroke-focus-ring focus-visible:ring-[3px] focus-visible:ring-stroke-focus-ring has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-bg-brand-solid text-fg-on-brand-solid [a]:hover:bg-bg-brand-solid/80",
        secondary:
        "bg-bg-neutral-muted text-fg-neutral-primary [a]:hover:bg-bg-neutral-muted/80",
        destructive:
        "bg-bg-critical-weak text-fg-neutral-primary [a]:hover:bg-bg-critical-weak/80",
        outline:
        "border-stroke-neutral-muted bg-bg-neutral-weak/30 text-fg-neutral-primary [a]:hover:bg-bg-neutral-muted [a]:hover:text-fg-neutral-tertiary",
        ghost:
        "hover:bg-bg-neutral-muted hover:text-fg-neutral-tertiary dark:hover:bg-bg-neutral-muted/50",
        link: "text-fg-neutral-primary underline-offset-4 hover:underline",
        essential: "rounded-full bg-bg-critical-weak text-fg-critical-contrast",
        replacement_needed: "rounded-full bg-bg-critical-weak text-fg-critical-contrast",
        substitute: "rounded-full bg-bg-warning-weak text-fg-warning-contrast",
        optional: "rounded-full bg-bg-positive-weak text-fg-positive-contrast",
        uncertain: "rounded-full bg-bg-neutral-muted text-fg-neutral-primary",
        method_change: "rounded-full bg-bg-informative-weak text-fg-informative-contrast",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
