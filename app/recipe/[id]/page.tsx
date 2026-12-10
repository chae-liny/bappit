import RecipeIngredientPage from "./RecipeIngredientPage";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RecipeIngredientPage recipeId={id} />;
}
