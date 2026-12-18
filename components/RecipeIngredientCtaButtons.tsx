import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type RecipeIngredientCtaButtonsProps = {
  showPersonalized: boolean;
  personalizedDisabled?: boolean;
  isPersonalizing?: boolean;
  onPersonalize: () => void;
  onUseOriginal: () => void;
  onDisabledPersonalizeClick?: () => void;
};

export function RecipeIngredientCtaButtons({
  showPersonalized,
  personalizedDisabled = false,
  isPersonalizing = false,
  onPersonalize,
  onUseOriginal,
  onDisabledPersonalizeClick,
}: RecipeIngredientCtaButtonsProps) {
  return (
    <div className="space-y-2">
      {showPersonalized && (
        <Button
          variant="brand"
          size="lg"
          className={cn("w-full font-semibold", personalizedDisabled && "opacity-50")}
          aria-disabled={personalizedDisabled}
          loading={!personalizedDisabled && isPersonalizing}
          loadingText="정리 중…"
          onClick={() => {
            if (personalizedDisabled) {
              onDisabledPersonalizeClick?.();
            } else {
              onPersonalize();
            }
          }}
        >
          내 재료에 맞춰 정리하기
        </Button>
      )}
      <Button
        variant={showPersonalized ? "secondary" : "brand"}
        size="lg"
        className="w-full"
        onClick={onUseOriginal}
      >
        기존 레시피대로 정리하기
      </Button>
    </div>
  );
}
