/** 긍정/부정 상세 피드백 최대 글자 수 */
export const SERVICE_FEEDBACK_MAX_LENGTH = 200;

/** 별도 의견 남기기 최대 글자 수 */
export const OPINION_MAX_LENGTH = 500;

/**
 * 자유 의견 텍스트를 Mixpanel에 전송하려면
 * 환경 변수 NEXT_PUBLIC_ENABLE_FEEDBACK_TEXT=true 를 설정하세요.
 *
 * 활성화 전 개인정보 처리방침 및 Mixpanel DPA 확인 필요.
 * 비활성화 시 칩 선택·글자 수 등 집계 데이터는 계속 수집됩니다.
 */
export const ENABLE_FEEDBACK_TEXT_TRACKING =
  process.env.NEXT_PUBLIC_ENABLE_FEEDBACK_TEXT === "true";
