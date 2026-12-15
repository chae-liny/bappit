export { cn } from "cn";

// 재료 수량 표시 정제 — 캐시된 과거 데이터에 "null"/"널" 문자열이 남아있는 경우 방어
const _INVALID_AMOUNTS = new Set(["null", "널", "undefined", "없음", "none", "-"]);
export function formatAmount(v: string | null | undefined): string | null {
  if (v === null || v === undefined) return null;
  const s = v.trim();
  return _INVALID_AMOUNTS.has(s.toLowerCase()) || s === "" ? null : s;
}
