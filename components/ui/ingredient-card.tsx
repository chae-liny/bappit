import { cn, formatChipAmount } from "@/lib/utils";
import { getIngredientEmoji } from "@/lib/emoji-map";
import type { FinalIngredient } from "@/lib/types";

interface IngredientCardProps {
  ing: FinalIngredient;
  horizontal?: boolean;
}

export function IngredientCard({ ing, horizontal = false }: IngredientCardProps) {
  const emoji = getIngredientEmoji(ing.name, ing.emoji);
  const origAmt = formatChipAmount(ing.amount);
  const sugAmt = formatChipAmount(ing.suggested_amount);
  const amount = origAmt ?? (sugAmt ? `${sugAmt}*` : null);

  if (horizontal) {
    return (
      <div className="rounded-lg p-3 bg-bg-neutral-muted flex flex-row items-center gap-3">
        <span className="text-2xl leading-none shrink-0" aria-hidden="true">{emoji}</span>
        <div className="flex flex-wrap gap-x-1 gap-y-0 min-w-0 items-center">
          <p className="type-label font-semibold text-fg-neutral break-words">{ing.name}</p>
          {amount && <span className="type-label font-normal text-fg-neutral-subtle">{amount}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg p-3 bg-bg-neutral-muted flex flex-col items-center gap-2">
      <span className="type-heading-2 leading-none" aria-hidden="true">{emoji}</span>
      <div className="flex flex-col items-center gap-0">
        <p className="type-label font-semibold text-fg-neutral break-words text-center w-full">{ing.name}</p>
        {amount && <span className="type-label font-normal text-fg-neutral-subtle text-center">{amount}</span>}
      </div>
    </div>
  );
}
