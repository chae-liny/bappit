import { Suspense } from "react";
import RecipeCardMainPage from "../RecipeCardMainPage";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense>
      <RecipeCardMainPage recipeId={id} />
    </Suspense>
  );
}
