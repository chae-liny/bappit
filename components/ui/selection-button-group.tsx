"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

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
      <button
        type="button"
        role="radio"
        aria-checked={value === "have"}
        onClick={(e) => { e.stopPropagation(); toggle("have"); }}
        className={cn(
          "flex-1 h-10 rounded-md flex items-center justify-center gap-2",
          "type-label transition-colors select-none",
          "bg-bg-neutral-muted border-2 active:bg-bg-neutral-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focus-ring",
          value === "have"
            ? "border-stroke-brand-solid text-fg-neutral"
            : "border-transparent text-fg-neutral-muted"
        )}
      >
        <Check className="w-5 h-5 shrink-0" strokeWidth={2} />
        있어요
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={value === "dont_have"}
        onClick={(e) => { e.stopPropagation(); toggle("dont_have"); }}
        className={cn(
          "flex-1 h-10 rounded-md flex items-center justify-center gap-2",
          "type-label transition-colors select-none",
          "bg-bg-neutral-muted border-2 active:bg-bg-neutral-muted/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stroke-focus-ring",
          value === "dont_have"
            ? "border-stroke-brand-solid text-fg-neutral"
            : "border-transparent text-fg-neutral-muted"
        )}
      >
        <X className="w-5 h-5 shrink-0" strokeWidth={2} />
        없어요
      </button>
    </div>
  );
}
