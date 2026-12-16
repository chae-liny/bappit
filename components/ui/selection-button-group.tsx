"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type SelectionValue = "have" | "dont_have";

interface SelectionButtonGroupProps {
  value: SelectionValue | null;
  onChange: (value: SelectionValue | null) => void;
  className?: string;
}

export function SelectionButtonGroup({ value, onChange, className }: SelectionButtonGroupProps) {
  function toggle(v: SelectionValue) {
    onChange(value === v ? null : v);
  }

  return (
    <div role="radiogroup" className={cn("flex gap-2", className)}>
      <Button
        variant="secondary"
        size="sm"
        type="button"
        role="radio"
        aria-checked={value === "have"}
        onClick={(e) => { e.stopPropagation(); toggle("have"); }}
        className={cn(
          "flex-1 h-10 type-label transition-colors select-none border-0 focus-visible:border-0",
          value === "have"
            ? "bg-bg-layer-default hover:bg-bg-layer-default active:bg-bg-layer-default shadow-[inset_0_0_0_2px_var(--stroke-brand-solid)] text-fg-neutral"
            : "text-fg-neutral-muted active:bg-bg-neutral-muted/70"
        )}
      >
        <Check className="w-5 h-5 shrink-0" strokeWidth={2} />
        있어요
      </Button>
      <Button
        variant="secondary"
        size="sm"
        type="button"
        role="radio"
        aria-checked={value === "dont_have"}
        onClick={(e) => { e.stopPropagation(); toggle("dont_have"); }}
        className={cn(
          "flex-1 h-10 type-label transition-colors select-none border-0 focus-visible:border-0",
          value === "dont_have"
            ? "bg-bg-layer-default hover:bg-bg-layer-default active:bg-bg-layer-default shadow-[inset_0_0_0_2px_var(--stroke-brand-solid)] text-fg-neutral"
            : "text-fg-neutral-muted active:bg-bg-neutral-muted/70"
        )}
      >
        <X className="w-5 h-5 shrink-0" strokeWidth={2} />
        없어요
      </Button>
    </div>
  );
}
