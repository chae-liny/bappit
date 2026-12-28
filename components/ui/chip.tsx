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
  /** 선택 시 재료명·수량에 취소선을 적용한다. '없는 재료' 선택처럼 선택이 '제외'를 뜻할 때만 사용. */
  strikeOnSelect?: boolean;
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
  strikeOnSelect = false,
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
        size === "md" && "px-2.5 h-8 type-caption-strong",
        // 선택 상태
        isSelected
          ? "bg-bg-layer-default border-stroke-brand-solid shadow-[inset_0_0_0_1px_var(--stroke-brand-solid)] text-fg-neutral-primary active:bg-bg-neutral-muted"
          : "bg-bg-layer-default border-stroke-neutral-subtle text-fg-neutral-primary hover:bg-bg-neutral-muted active:bg-bg-neutral-weak",
        className
      )}
    >
      {/* 이름·공백·수량을 한 인라인 흐름에 두어 취소선이 사이 공백까지 이어지게 한다 */}
      <span
        className={cn(
          "whitespace-nowrap decoration-1",
          strikeOnSelect && isSelected && "line-through text-fg-neutral-secondary"
        )}
      >
        {name}
        {displayAmount && (
          <>
            {" "}
            <span className={cn(
              size === "lg" ? "type-body-2" : "type-caption",
              isSelected ? "text-fg-neutral-secondary" : "text-fg-neutral-tertiary"
            )}>
              {displayAmount}
            </span>
          </>
        )}
      </span>
    </button>
  );
}
