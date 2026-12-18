// 중앙 AI 설정 — 여기서만 변경하면 모든 라우트에 적용됩니다.
// PROMPT_VERSION 또는 SCHEMA_VERSION을 올리면 기존 추출 캐시가 자동 무효화됩니다.

export const AI_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

// 개별 Gemini 호출당 최대 대기 시간 (ms). 이 값을 초과하면 gemini_timeout으로 처리.
export const GEMINI_CALL_TIMEOUT_MS = 30_000;

// 요청 전체 예산 (추출+정규화 합계). Vercel 120s 한계 대비 안전 여유 확보.
export const TOTAL_BUDGET_MS = 55_000;

// temperature: 0 → 최대 결정성 (0.1에서 변경)
// Gemini Flash Lite는 seed 파라미터를 공식 지원하지 않으므로 temperature:0이 최선
export const GENERATION_CONFIG = {
  responseMimeType: "application/json" as const,
  temperature: 0,
  maxOutputTokens: 8192,
};

// 버전 상수 — 프롬프트·스키마·정책 변경 시 올려서 캐시 무효화
export const EXTRACT_PROMPT_VERSION = "10"; // 원본 수량과 누락 수량·단위 추정값 분리
export const SCHEMA_VERSION = "3"; // suggested_amount 필드 추가
export const POLICY_VERSION = "6"; // 조리 단계 수량 제거를 표시 단계로 이동 (데이터 보존)

// 캐시 키에 포함되는 버전 조합
export const EXTRACT_CACHE_VERSION = `ep${EXTRACT_PROMPT_VERSION}_s${SCHEMA_VERSION}_p${POLICY_VERSION}`;

// verdict 캐시 버전 — verdict 프롬프트·스키마 변경 시 올려서 무효화
export const VERDICT_PROMPT_VERSION = "3"; // 보유 재료의 수량·단위 추정값을 카드까지 유지
export const VERDICT_CACHE_VERSION = `vp${VERDICT_PROMPT_VERSION}`;
