"use client";

import { useEffect } from "react";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "next/navigation";
import { DUMMY_EXTRACTION } from "@/lib/dummy-data";
import { saveRecipe } from "@/lib/recipe-store";

const DEMO_ID = "demo";

export default function DemoPage() {
  const router = useRouter();

  useEffect(() => {
    // is_key_ingredient 주입 (팽이버섯·달걀·밥 → 주재료 3개)
    const KEY_IDS = new Set(["i1", "i2", "i3"]);
    const extraction = {
      ...DUMMY_EXTRACTION,
      ingredients: DUMMY_EXTRACTION.ingredients.map((ing) => ({
        ...ing,
        is_key_ingredient: KEY_IDS.has(ing.id),
      })),
    };

    saveRecipe({
      recipeId: DEMO_ID,
      extraction,
      excluded: [],
      replacementStatus: {},
    });

    router.replace(`/recipe/${DEMO_ID}`);
  }, [router]);

  return (
    <div className="min-h-dvh sm:min-h-full flex items-center justify-center">
      <Spinner className="size-6 text-fg-neutral-primary" />
    </div>
  );
}
