import { cn, formatChipAmount } from "@/lib/utils";
import { getIngredientEmoji } from "@/lib/emoji-map";
import type { FinalIngredient } from "@/lib/types";

interface IngredientCardProps {
  ing: FinalIngredient;
  horizontal?: boolean;
}

export function IngredientCard({ ing, horizontal = false }: IngredientCardProps) {
  const emoji = getIngredientEmoji(ing.name, ing.emoji);

  return (
    <div
      className={cn(
        "rounded-lg p-3 bg-bg-neutral-muted",
        horizontal ? "flex flex-row items-center gap-3" : "flex flex-col items-center gap-1"
      )}
    >
      <span
        className={cn("leading-none shrink-0", horizontal ? "text-2xl" : "text-xl")}
        aria-hidden="true"
      >
        {emoji}
      </span>
      <div
        className={cn(
          "flex flex-wrap gap-x-1 gap-y-0 min-w-0",
          horizontal ? "items-center" : "items-center justify-center"
        )}
      >
        <p className={cn("type-label font-semibold text-fg-neutral break-words", !horizontal && "text-center")}>
          {ing.name}
        </p>
        {formatChipAmount(ing.amount) && (
          <span className="type-label font-normal text-fg-neutral-subtle">{formatChipAmount(ing.amount)}</span>
        )}
      </div>
    </div>
  );
}
