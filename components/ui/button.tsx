import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding font-semibold whitespace-nowrap transition-all outline-none select-none focus-visible:border-stroke-focus-ring focus-visible:ring-[3px] focus-visible:ring-stroke-focus-ring active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-stroke-neutral-weak [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-bg-brand-solid text-fg-on-brand-solid hover:bg-bg-brand-solid/80",
        secondary:
          "bg-bg-neutral-muted text-fg-neutral-primary hover:bg-[color-mix(in_oklch,var(--bg-neutral-muted),var(--fg-neutral-primary)_5%)] aria-expanded:bg-bg-neutral-muted aria-expanded:text-fg-neutral-primary",
        outline:
          "bg-bg-layer-default border-stroke-neutral-subtle text-fg-neutral-primary hover:bg-bg-neutral-muted",
        ghost:
          "hover:text-fg-neutral-primary aria-expanded:text-fg-neutral-primary",
        white:
          "bg-bg-layer-default text-fg-neutral-secondary hover:bg-bg-neutral-muted active:bg-bg-neutral-weak",
        destructive:
          "bg-bg-critical-weak text-fg-critical-contrast hover:bg-bg-critical-weak/80",
        link: "text-fg-neutral-primary underline-offset-4 hover:underline",
        brand: "bg-bg-brand-solid text-fg-on-brand-solid hover:bg-bg-brand-solid-pressed active:bg-bg-brand-solid-pressed",
      },
      size: {
        md:
          "h-10 text-sm gap-1.5 px-3 rounded-md has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-7 text-xs gap-1 px-2.5 rounded-sm has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 type-caption-strong gap-1 px-3 rounded-sm-plus has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-14 text-base gap-2 px-6 has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5",
        icon: "size-11 text-sm rounded-full",
        "icon-xs": "size-7 text-xs rounded-full [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-10 text-sm rounded-full",
        "icon-lg": "size-12 text-base rounded-full",
      },
    },
    // 행동 유도 버튼(채움·아웃라인 보조)은 크기와 무관하게 Full Radius.
    // size 클래스보다 뒤에 적용되도록 compoundVariants로 둔다.
    compoundVariants: [
      {
        variant: ["default", "brand", "secondary", "outline"],
        className: "rounded-full",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "md",
  asChild = false,
  loading = false,
  loadingText = "로딩 중…",
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean
    loadingText?: React.ReactNode
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size }), loading && "disabled:opacity-100 text-fg-on-brand-solid", className)}
      {...props}
    >
      {loading ? (
        <span className="flex items-center justify-center gap-2">
          <Spinner className="size-5" aria-hidden="true" />
          {loadingText}
        </span>
      ) : children}
    </Comp>
  )
}

export { Button, buttonVariants }
