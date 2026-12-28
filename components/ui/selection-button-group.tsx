"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type SelectionValue = "have" | "dont_have";

interface SelectionButtonGroupProps {
  value: SelectionValue | null;
  onChange: (value: SelectionValue | null) => void;
  className?: string;
  isHighlighted?: boolean;
}

export function SelectionButtonGroup({ value, onChange, className, isHighlighted = false }: SelectionButtonGroupProps) {
  function toggle(v: SelectionValue) {
    onChange(value === v ? null : v);
  }

  // 선택 전 상태에서만 펄스 적용 (선택 완료 시 기존 브랜드 테두리로 전환)
  const pulseClass = isHighlighted && value === null
    ? "animate-[selection-pulse_0.75s_ease-in-out_2_forwards]"
    : "";

  return (
    <div role="radiogroup" className={cn("flex gap-2", className)}>
      <Button
        variant="secondary"
        size="md"
        type="button"
        role="radio"
        aria-checked={value === "have"}
        onClick={(e) => { e.stopPropagation(); toggle("have"); }}
        className={cn(
          "flex-1 rounded-md type-label transition-colors select-none border-0 focus-visible:border-0",
          value === "have"
            ? "bg-bg-layer-default hover:bg-bg-layer-default active:bg-bg-layer-default shadow-[inset_0_0_0_2px_var(--stroke-brand-solid)] text-fg-neutral-primary"
            : "text-fg-neutral-secondary active:bg-bg-neutral-muted/70",
          pulseClass
        )}
      >
        <Check className="w-5 h-5 shrink-0" strokeWidth={2} />
        있어요
      </Button>
      <Button
        variant="secondary"
        size="md"
        type="button"
        role="radio"
        aria-checked={value === "dont_have"}
        onClick={(e) => { e.stopPropagation(); toggle("dont_have"); }}
        className={cn(
          "flex-1 rounded-md type-label transition-colors select-none border-0 focus-visible:border-0",
          value === "dont_have"
            ? "bg-bg-layer-default hover:bg-bg-layer-default active:bg-bg-layer-default shadow-[inset_0_0_0_2px_var(--stroke-brand-solid)] text-fg-neutral-primary"
            : "text-fg-neutral-secondary active:bg-bg-neutral-muted/70",
          pulseClass
        )}
      >
        <X className="w-5 h-5 shrink-0" strokeWidth={2} />
        없어요
      </Button>
    </div>
  );
}
