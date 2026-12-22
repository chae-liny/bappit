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
          내 재료로 레시피 만들기
        </Button>
      )}
      <Button
        variant={showPersonalized ? "outline" : "brand"}
        size="lg"
        className="w-full"
        onClick={onUseOriginal}
      >
        기존 재료로 레시피 만들기
      </Button>
    </div>
  );
}
