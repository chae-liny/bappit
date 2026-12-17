// 중앙 AI 설정 — 여기서만 변경하면 모든 라우트에 적용됩니다.
// PROMPT_VERSION 또는 SCHEMA_VERSION을 올리면 기존 추출 캐시가 자동 무효화됩니다.

export const AI_MODEL = "gemini-3.5-flash-lite";
export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";

// temperature: 0 → 최대 결정성 (0.1에서 변경)
// Gemini Flash Lite는 seed 파라미터를 공식 지원하지 않으므로 temperature:0이 최선
export const GENERATION_CONFIG = {
  responseMimeType: "application/json" as const,
  temperature: 0,
  maxOutputTokens: 8192,
};

// 버전 상수 — 프롬프트·스키마·정책 변경 시 올려서 캐시 무효화
export const EXTRACT_PROMPT_VERSION = "9"; // source_tips 어미 제약 명시 — (으)세요·주세요 형태 금지하여 filterCookingTips 통과 보장
export const SCHEMA_VERSION = "3"; // suggested_amount 필드 추가
export const POLICY_VERSION = "6"; // 조리 단계 수량 제거를 표시 단계로 이동 (데이터 보존)

// 캐시 키에 포함되는 버전 조합
export const EXTRACT_CACHE_VERSION = `ep${EXTRACT_PROMPT_VERSION}_s${SCHEMA_VERSION}_p${POLICY_VERSION}`;

// verdict 캐시 버전 — verdict 프롬프트·스키마 변경 시 올려서 무효화
export const VERDICT_PROMPT_VERSION = "1";
export const VERDICT_CACHE_VERSION = `vp${VERDICT_PROMPT_VERSION}`;
