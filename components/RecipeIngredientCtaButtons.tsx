import { Button } from "@/components/ui/button";

type RecipeIngredientCtaButtonsProps = {
  showPersonalized: boolean;
  personalizedDisabled?: boolean;
  isPersonalizing?: boolean;
  onPersonalize: () => void;
  onUseOriginal: () => void;
};

export function RecipeIngredientCtaButtons({
  showPersonalized,
  personalizedDisabled = false,
  isPersonalizing = false,
  onPersonalize,
  onUseOriginal,
}: RecipeIngredientCtaButtonsProps) {
  return (
    <div className="space-y-2">
      {showPersonalized && (
        <Button
          variant="brand"
          size="lg"
          className="w-full font-semibold"
          disabled={personalizedDisabled}
          loading={isPersonalizing}
          loadingText="정리 중…"
          onClick={onPersonalize}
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
