import { cn } from "cn";
import { formatIngredientAmount } from "@/lib/utils";

export interface IngredientChipProps {
  name: string;
  amount?: string | null;
  suggestedAmount?: string | null;
  isSelected?: boolean;
  onToggle?: () => void;
  disabled?: boolean;
  className?: string;
}

export function IngredientChip({
  name,
  amount,
  suggestedAmount,
  isSelected = false,
  onToggle,
  disabled = false,
  className,
}: IngredientChipProps) {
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
        "inline-flex items-center px-3.5 h-10 rounded-full",
        "type-label cursor-pointer select-none transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-focus-ring focus-visible:ring-offset-1",
        "disabled:opacity-50 disabled:pointer-events-none",
        isSelected
          ? "bg-bg-brand-solid border border-transparent text-fg-on-brand-solid active:bg-bg-brand-solid-pressed"
          : "bg-bg-neutral-muted border border-transparent text-fg-neutral hover:bg-bg-neutral-muted active:bg-bg-neutral-muted/70",
        className
      )}
    >
      <span className="whitespace-nowrap">{name}</span>
      {displayAmount && (
        <span className={cn(
          "ml-1 type-body-2 whitespace-nowrap",
          isSelected ? "text-fg-on-brand-solid/70" : "text-fg-neutral-muted"
        )}>
          {displayAmount}
        </span>
      )}
    </button>
  );
}
