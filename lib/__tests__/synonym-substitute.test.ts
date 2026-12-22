import { describe, expect, it } from "vitest";
import { isSynonymOrHyponymSubstitute } from "../extract-validator";

// ── true: 무의미한 자기 대체 (차단 대상) ──────────────────────────────────────

describe("완전 동일명", () => {
  it("정규화 후 동일한 이름은 true", () => {
    expect(isSynonymOrHyponymSubstitute("어묵", "어묵")).toBe(true);
  });
  it("앞뒤 공백 있어도 동일", () => {
    expect(isSynonymOrHyponymSubstitute(" 소금 ", "소금")).toBe(true);
  });
});

describe("알려진 동의어 쌍", () => {
  it("달걀 → 계란", () => {
    expect(isSynonymOrHyponymSubstitute("달걀", "계란")).toBe(true);
  });
  it("계란 → 달걀 (역방향)", () => {
    expect(isSynonymOrHyponymSubstitute("계란", "달걀")).toBe(true);
  });
});

describe("형태 수식어 (사각·길쭉)", () => {
  it("어묵 → 사각어묵 차단", () => {
    expect(isSynonymOrHyponymSubstitute("어묵", "사각어묵")).toBe(true);
  });
  it("어묵 → 길쭉어묵 차단", () => {
    expect(isSynonymOrHyponymSubstitute("어묵", "길쭉어묵")).toBe(true);
  });
});

describe("색상 수식어 (적·백·흑·흰)", () => {
  it("양파 → 적양파 차단", () => {
    expect(isSynonymOrHyponymSubstitute("양파", "적양파")).toBe(true);
  });
  it("설탕 → 백설탕 차단", () => {
    expect(isSynonymOrHyponymSubstitute("설탕", "백설탕")).toBe(true);
  });
  it("설탕 → 흑설탕 차단", () => {
    expect(isSynonymOrHyponymSubstitute("설탕", "흑설탕")).toBe(true);
  });
  it("우유 → 흰우유 차단", () => {
    expect(isSynonymOrHyponymSubstitute("우유", "흰우유")).toBe(true);
  });
});

describe("간장 계열 접두사 (진·국·왜·조선)", () => {
  it("간장 → 진간장 차단", () => {
    expect(isSynonymOrHyponymSubstitute("간장", "진간장")).toBe(true);
  });
  it("간장 → 국간장 차단", () => {
    expect(isSynonymOrHyponymSubstitute("간장", "국간장")).toBe(true);
  });
  it("간장 → 왜간장 차단", () => {
    expect(isSynonymOrHyponymSubstitute("간장", "왜간장")).toBe(true);
  });
  it("간장 → 조선간장 차단", () => {
    expect(isSynonymOrHyponymSubstitute("간장", "조선간장")).toBe(true);
  });
});

describe("지방 함량 수식어 (저지방·무지방)", () => {
  it("우유 → 저지방 우유 차단 (공백 포함)", () => {
    expect(isSynonymOrHyponymSubstitute("우유", "저지방 우유")).toBe(true);
  });
  it("두유 → 무지방두유 차단", () => {
    expect(isSynonymOrHyponymSubstitute("두유", "무지방두유")).toBe(true);
  });
});

describe("가공 형태 수식어 (다진·냉동·생·건조)", () => {
  it("마늘 → 다진 마늘 차단 (공백 포함)", () => {
    expect(isSynonymOrHyponymSubstitute("마늘", "다진 마늘")).toBe(true);
  });
  it("마늘 → 다진마늘 차단 (공백 없음)", () => {
    expect(isSynonymOrHyponymSubstitute("마늘", "다진마늘")).toBe(true);
  });
  it("새우 → 냉동새우 차단", () => {
    expect(isSynonymOrHyponymSubstitute("새우", "냉동새우")).toBe(true);
  });
  it("굴 → 냉동굴 차단", () => {
    expect(isSynonymOrHyponymSubstitute("굴", "냉동굴")).toBe(true);
  });
  it("오이 → 생오이 차단", () => {
    expect(isSynonymOrHyponymSubstitute("오이", "생오이")).toBe(true);
  });
});

describe("연두부 (연 수식어)", () => {
  it("두부 → 연두부 차단", () => {
    expect(isSynonymOrHyponymSubstitute("두부", "연두부")).toBe(true);
  });
});

describe("가공 형태 역방향 (원본이 더 구체적)", () => {
  it("다진마늘 → 마늘 차단 (원본에 가공 수식어)", () => {
    expect(isSynonymOrHyponymSubstitute("다진마늘", "마늘")).toBe(true);
  });
  it("냉동새우 → 새우 차단", () => {
    expect(isSynonymOrHyponymSubstitute("냉동새우", "새우")).toBe(true);
  });
});

// ── false: 유효한 대체 (차단 안 됨) ──────────────────────────────────────────

describe("유효한 대체재 — 서로 다른 종류", () => {
  it("진간장 → 양조간장 허용 (서로 포함 관계 아님)", () => {
    expect(isSynonymOrHyponymSubstitute("진간장", "양조간장")).toBe(false);
  });
  it("흑설탕 → 백설탕 허용 (서로 포함 관계 아님)", () => {
    expect(isSynonymOrHyponymSubstitute("흑설탕", "백설탕")).toBe(false);
  });
  it("굴소스 → 간장 허용", () => {
    expect(isSynonymOrHyponymSubstitute("굴소스", "간장")).toBe(false);
  });
  it("돼지고기 → 닭고기 허용", () => {
    expect(isSynonymOrHyponymSubstitute("돼지고기", "닭고기")).toBe(false);
  });
  it("버터 → 식용유 허용", () => {
    expect(isSynonymOrHyponymSubstitute("버터", "식용유")).toBe(false);
  });
  it("어묵 → 두부 허용", () => {
    expect(isSynonymOrHyponymSubstitute("어묵", "두부")).toBe(false);
  });
  it("고추장 → 된장 허용", () => {
    expect(isSynonymOrHyponymSubstitute("고추장", "된장")).toBe(false);
  });
  it("양파 → 대파 허용 (다른 채소)", () => {
    expect(isSynonymOrHyponymSubstitute("양파", "대파")).toBe(false);
  });
  it("삼겹살 → 목살 허용 (다른 부위)", () => {
    expect(isSynonymOrHyponymSubstitute("삼겹살", "목살")).toBe(false);
  });
});

describe("포함 관계가 있어도 수식어 아닌 경우 허용", () => {
  it("가지 → 가지볶음소스 — diff가 수식어 목록에 없어 허용", () => {
    // "가지볶음소스".includes("가지") = true, diff = "볶음소스" → NOT in HYPONYM_MODIFIERS → false
    expect(isSynonymOrHyponymSubstitute("가지", "가지볶음소스")).toBe(false);
  });
  it("소시지 → 비엔나소시지 — diff '비엔나'는 수식어 목록에 없어 허용", () => {
    expect(isSynonymOrHyponymSubstitute("소시지", "비엔나소시지")).toBe(false);
  });
});

describe("빈 값 처리", () => {
  it("original이 빈 문자열이면 false", () => {
    expect(isSynonymOrHyponymSubstitute("", "소금")).toBe(false);
  });
  it("substitute가 빈 문자열이면 false", () => {
    expect(isSynonymOrHyponymSubstitute("소금", "")).toBe(false);
  });
});
