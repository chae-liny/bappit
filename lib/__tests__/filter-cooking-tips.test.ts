import { describe, it, expect } from "vitest";
import { filterCookingTips, selectCookingTips } from "../cooking-steps";

// 팁 필터 회귀 테스트
// filterCookingTips는 ~해요·~어요·~아요 형태만 통과시키고
// (으)세요·주세요 형태를 차단한다.
// AI 프롬프트(ep9~)가 세요·주세요 형태를 금지하므로
// 올바른 프롬프트를 사용하면 필터에서 탈락하는 팁이 없어야 한다.

describe("filterCookingTips — 어미 형식 필터", () => {
  const noSteps: string[] = [];
  const noNames: string[] = [];

  it("~해요. 형태 팁은 통과한다", () => {
    const tips = ["냉장 보관해요.", "간장 양을 조절해요.", "마지막에 참기름을 뿌려야 맛있어요."];
    const result = filterCookingTips(tips, noSteps, noNames);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((t) => t.endsWith("요."))).toBe(true);
  });

  it("~어요. / ~아요. 형태 팁은 통과한다", () => {
    const tips = ["불이 너무 세면 타요.", "오래 볶으면 질겨요.", "소금은 마지막에 넣어야 간이 잘 배어요."];
    const result = filterCookingTips(tips, noSteps, noNames);
    expect(result.length).toBeGreaterThan(0);
  });

  it("(으)세요 형태 팁은 차단된다 — AI가 해당 형태를 반환하지 않아야 하는 이유", () => {
    // ep8 이전 AI가 세요 형태를 반환했을 때 모두 필터에서 탈락함을 검증
    const tips = ["냉장 보관하세요.", "너무 오래 익히지 않도록 주의하세요.", "간장 양을 조절하세요."];
    const result = filterCookingTips(tips, noSteps, noNames);
    expect(result.length).toBe(0);
  });

  it("(으)세요 형태 팁은 차단된다 — 주세요 없이 하세요/보관하세요/조절하세요 등", () => {
    // normalizeCookingSentence는 '[아어여해려워] 주세요'만 변환하므로
    // '(으)세요' 단독 형태(앞에 주 없음)는 변환되지 않고 필터에서 탈락함
    const tips = ["간장은 적게 넣으세요.", "남은 재료는 냉장 보관하세요.", "불 조절에 주의하세요."];
    const result = filterCookingTips(tips, noSteps, noNames);
    expect(result.length).toBe(0);
  });

  it("홍보·인사 문구는 차단된다", () => {
    const tips = ["맛있게 드세요!", "구독 부탁해요.", "감사합니다."];
    const result = filterCookingTips(tips, noSteps, noNames);
    expect(result.length).toBe(0);
  });

  it("조리 단계와 중복된 팁은 차단된다", () => {
    const steps = ["양파를 볶아요."];
    const tips = ["양파를 볶아요."];
    const result = filterCookingTips(tips, steps, ["양파"]);
    expect(result.length).toBe(0);
  });

  it("보관·주의·방지 관련 팁은 단계 중복 여부와 무관하게 통과한다", () => {
    const steps = ["양파를 볶아요."];
    const tips = ["남은 재료는 냉장 보관해요."];
    const result = filterCookingTips(tips, steps, ["양파"]);
    expect(result.length).toBeGreaterThan(0);
  });

  it("빈 배열 입력 → 빈 배열 반환", () => {
    expect(filterCookingTips([], noSteps, noNames)).toEqual([]);
  });

  it("배열이 아닌 입력 → 빈 배열 반환", () => {
    expect(filterCookingTips(null, noSteps, noNames)).toEqual([]);
    expect(filterCookingTips(undefined, noSteps, noNames)).toEqual([]);
    expect(filterCookingTips("not an array", noSteps, noNames)).toEqual([]);
  });
});

describe("팁 최대 2개 선별", () => {
  it("3개 이상이면 조리 실패 방지와 성공에 도움이 되는 팁을 우선한다", () => {
    const tips = ["남은 음식은 냉장 보관해요.", "불을 낮춰 타지 않게 볶아요.", "약불에서 천천히 익혀 식감을 살려요."];
    expect(filterCookingTips(tips, [], [])).toEqual(tips.slice(1));
  });

  it("기존 저장본에도 같은 선별 기준을 적용하고 원래 순서를 유지한다", () => {
    const tips = ["간을 맞춰요.", "불을 낮춰 타지 않게 볶아요.", "냉장 보관해요."];
    expect(selectCookingTips(tips)).toEqual(tips.slice(0, 2));
  });

  it("팁이 1개면 1개, 없으면 빈 배열을 반환한다", () => {
    expect(selectCookingTips(["약불에서 익혀요."])).toEqual(["약불에서 익혀요."]);
    expect(selectCookingTips([])).toEqual([]);
    expect(selectCookingTips(undefined)).toEqual([]);
  });
});

describe("filterCookingTips — '해 주세요' → '해요' 변환 경로", () => {
  const noSteps: string[] = [];
  const noNames: string[] = [];

  it("'~어/아/여/해/려/워 주세요' 형태는 normalizeCookingSentence가 '~어요' 형태로 변환하여 통과한다", () => {
    // ep9 프롬프트는 이 형태도 사용 금지하지만, 혹시 반환될 경우에도 올바르게 처리됨을 검증
    const tips = ["재료를 미리 볶아 주세요.", "불을 약하게 해 주세요."];
    const result = filterCookingTips(tips, noSteps, noNames);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((t) => !t.includes("주세요"))).toBe(true);
  });
});
