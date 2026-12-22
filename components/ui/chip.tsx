import { cn } from "cn";
import { formatIngredientAmount } from "@/lib/utils";

export interface ChipProps {
  name: string;
  amount?: string | null;
  suggestedAmount?: string | null;
  isSelected?: boolean;
  onToggle?: () => void;
  disabled?: boolean;
  size?: "lg" | "md";
  className?: string;
}

export function Chip({
  name,
  amount,
  suggestedAmount,
  isSelected = false,
  onToggle,
  disabled = false,
  size = "lg",
  className,
}: ChipProps) {
  const displayAmount = amount === undefined && suggestedAmount === undefined
    ? null
    : formatIngredientAmount(amount, suggestedAmount);

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onToggle}
      disabled={disabled}
      className={cn(
        "inline-flex items-center rounded-full",
        "cursor-pointer select-none transition-colors",
        "border",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-focus-ring focus-visible:ring-offset-1",
        "disabled:opacity-50 disabled:pointer-events-none",
        // size 베리언트
        size === "lg" && "px-3.5 h-10 type-label",
        size === "md" && "px-2.5 h-7 type-caption-strong",
        // 선택 상태
        isSelected
          ? "bg-bg-brand-weak border-stroke-brand-weak text-fg-neutral-primary active:bg-bg-brand-weak-pressed"
          : "bg-bg-layer-default border-stroke-neutral-muted text-fg-neutral-primary hover:bg-bg-neutral-muted active:bg-bg-neutral-weak",
        className
      )}
    >
      <span className="whitespace-nowrap">{name}</span>
      {displayAmount && (
        <span className={cn(
          "ml-1 whitespace-nowrap",
          size === "lg" ? "type-body-2" : "type-caption",
          isSelected ? "text-fg-neutral-secondary" : "text-fg-neutral-tertiary"
        )}>
          {displayAmount}
        </span>
      )}
    </button>
  );
}
