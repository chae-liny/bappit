// 현재 탭 세션 동안만 유지되는 in-memory 이미지 저장소
// sessionStorage와 별개로 관리하여 용량 초과·직렬화 실패와 무관하게 이미지 접근 보장
const store = new Map<string, string[]>();

export function setImageDataUrls(recipeId: string, urls: string[]): void {
  store.set(recipeId, urls);
}

export function getImageDataUrls(recipeId: string): string[] {
  return store.get(recipeId) ?? [];
}

export function clearImageDataUrls(recipeId: string): void {
  store.delete(recipeId);
}
