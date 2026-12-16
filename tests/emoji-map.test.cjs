const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const ts = require("typescript");

const compiled = ts.transpileModule(readFileSync("lib/emoji-map.ts", "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const mod = { exports: {} };
new Function("exports", compiled)(mod.exports);
const { getDishEmoji } = mod.exports;

// 헬퍼
const emoji = (title, method) => getDishEmoji(title, method ?? null, null);

test("파스타류 → 🍝", () => {
  assert.equal(emoji("크림파스타"), "🍝");
  assert.equal(emoji("로제파스타"), "🍝");
  assert.equal(emoji("오일파스타"), "🍝");
  assert.equal(emoji("스파게티"), "🍝");
  // 볶음파스타도 파스타로
  assert.equal(emoji("볶음파스타"), "🍝");
});

test("국수·면류 → 🍜", () => {
  assert.equal(emoji("비빔국수"), "🍜");
  assert.equal(emoji("잔치국수"), "🍜");
  assert.equal(emoji("라면"), "🍜");
  assert.equal(emoji("우동"), "🍜");
  assert.equal(emoji("냉면"), "🍜");
  // 볶음우동도 🍜 (볶음보다 면 우선)
  assert.equal(emoji("볶음우동"), "🍜");
});

test("덮밥·카레류 → 🍛", () => {
  assert.equal(emoji("참치마요덮밥"), "🍛");
  assert.equal(emoji("제육덮밥"), "🍛");
  assert.equal(emoji("카레라이스"), "🍛");
  assert.equal(emoji("비빔밥"), "🍛");
  assert.equal(emoji("오므라이스"), "🍛");
  // 닭가슴살 덮밥도 덮밥 우선
  assert.equal(emoji("닭가슴살 덮밥"), "🍛");
});

test("볶음밥·리조또·파에야·떡볶이 → 🥘", () => {
  assert.equal(emoji("김치볶음밥"), "🥘");
  assert.equal(emoji("계란볶음밥"), "🥘");
  assert.equal(emoji("버섯리조또"), "🥘");
  assert.equal(emoji("해산물파에야"), "🥘");
  assert.equal(emoji("로제떡볶이"), "🥘");
  assert.equal(emoji("국물떡볶이"), "🥘");
  // 닭가슴살 볶음밥도 볶음밥 우선
  assert.equal(emoji("닭가슴살 볶음밥"), "🥘");
});

test("볶음·조림·무침류 → 🥘", () => {
  assert.equal(emoji("제육볶음"), "🥘");
  assert.equal(emoji("오징어볶음"), "🥘");
  assert.equal(emoji("소시지야채볶음"), "🥘");
  assert.equal(emoji("감자조림"), "🥘");
  assert.equal(emoji("시금치무침"), "🥘");
});

test("찌개·전골·국·탕류 → 🍲", () => {
  assert.equal(emoji("김치찌개"), "🍲");
  assert.equal(emoji("순두부찌개"), "🍲");
  assert.equal(emoji("해물전골"), "🍲");
  assert.equal(emoji("미역국"), "🍲");
  assert.equal(emoji("갈비탕"), "🍲");
  assert.equal(emoji("설렁탕"), "🍲");
  assert.equal(emoji("국밥"), "🍲");
  assert.equal(emoji("수프"), "🍲");
});

test("탕 접미 매칭: 탕수육은 🍲가 아님", () => {
  // 탕수육의 '탕'은 어말이 아니므로 국/탕 패턴에 걸리지 않아야 함
  assert.notEqual(emoji("탕수육"), "🍲");
});

test("국 접미 매칭: 국수는 🍲가 아님", () => {
  // '국수'의 '국'은 suffix가 아님 → 국수 패턴(🍜)으로 처리
  assert.equal(emoji("국수"), "🍜");
});

test("죽·오트밀 → 🥣", () => {
  assert.equal(emoji("전복죽"), "🥣");
  assert.equal(emoji("참치죽"), "🥣");
  assert.equal(emoji("오트밀"), "🥣");
  // 죽순은 suffix 아님 → 🥣 아님
  assert.notEqual(emoji("죽순볶음"), "🥣");
  assert.equal(emoji("죽순볶음"), "🥘"); // 볶음 패턴
});

test("샐러드·포케 → 🥗", () => {
  assert.equal(emoji("닭가슴살샐러드"), "🥗");
  assert.equal(emoji("두부샐러드"), "🥗");
  assert.equal(emoji("포케볼"), "🥗");
  // 닭가슴살 샐러드
  assert.equal(emoji("닭가슴살 샐러드"), "🥗");
});

test("샌드위치·버거 → 🥪", () => {
  assert.equal(emoji("에그마요샌드위치"), "🥪");
  assert.equal(emoji("햄치즈샌드위치"), "🥪");
  assert.equal(emoji("버거"), "🥪");
  // 닭가슴살 샌드위치
  assert.equal(emoji("닭가슴살 샌드위치"), "🥪");
});

test("토스트 → 🍞", () => {
  assert.equal(emoji("프렌치토스트"), "🍞");
  assert.equal(emoji("길거리토스트"), "🍞");
  assert.equal(emoji("토스트"), "🍞");
});

test("만두 → 🥟", () => {
  assert.equal(emoji("군만두"), "🥟");
  assert.equal(emoji("찐만두"), "🥟");
  // 만두국은 어말 '국'이 매칭 → 국물 요리(🍲)로 분류
  assert.equal(emoji("만두국"), "🍲");
});

test("김밥·주먹밥 → 🍙", () => {
  assert.equal(emoji("참치김밥"), "🍙");
  assert.equal(emoji("계란김밥"), "🍙");
  assert.equal(emoji("참치주먹밥"), "🍙");
});

test("팬케이크·와플 → 🥞", () => {
  assert.equal(emoji("바나나팬케이크"), "🥞");
  assert.equal(emoji("핫케이크"), "🥞");
  assert.equal(emoji("와플"), "🥞");
});

test("케이크·파이 → 🍰", () => {
  assert.equal(emoji("치즈케이크"), "🍰");
  assert.equal(emoji("당근케이크"), "🍰");
  assert.equal(emoji("애플파이"), "🍰");
});

test("쿠키·마카롱 → 🍪", () => {
  assert.equal(emoji("초코칩쿠키"), "🍪");
  assert.equal(emoji("오트밀쿠키"), "🍪"); // 오트밀 keyword보다 쿠키가 뒤에 오지만 쿠키 패턴이 먼저 매칭
  assert.equal(emoji("마카롱"), "🍪");
});

test("스무디·셰이크 → 🥤", () => {
  assert.equal(emoji("딸기스무디"), "🥤");
  assert.equal(emoji("바나나셰이크"), "🥤");
});

test("스테이크 → 🥩", () => {
  assert.equal(emoji("스테이크"), "🥩");
  assert.equal(emoji("안심스테이크"), "🥩");
});

test("닭고기 요리 → 🍗 (재료+조리법 조합)", () => {
  assert.equal(emoji("닭구이"), "🍗");
  assert.equal(emoji("닭강정"), "🍗");
  assert.equal(emoji("닭가슴살 구이"), "🍗");
  assert.equal(emoji("치킨"), "🍗");
  assert.equal(emoji("프라이드치킨"), "🍗");
});

test("생선 요리 → 🐟 (재료+조리법 조합)", () => {
  assert.equal(emoji("고등어구이"), "🐟");
  assert.equal(emoji("연어구이"), "🐟");
  assert.equal(emoji("참치구이"), "🐟");
  assert.equal(emoji("생선조림"), "🐟");
  // 참치마요덮밥은 덮밥 패턴 우선
  assert.equal(emoji("참치마요덮밥"), "🍛");
});

test("고기구이 → 🥩 (재료+조리법 조합)", () => {
  assert.equal(emoji("목살구이"), "🥩");
  assert.equal(emoji("삼겹살구이"), "🥩");
});

test("계란/달걀 요리 → 🍳", () => {
  assert.equal(emoji("계란말이"), "🍳");
  assert.equal(emoji("달걀말이"), "🍳");
  assert.equal(emoji("오믈렛"), "🍳");
  assert.equal(emoji("스크램블에그"), "🍳");
  assert.equal(emoji("계란찜"), "🍳");
  assert.equal(emoji("계란프라이"), "🍳");
});

test("일반 조리법 → 🍳", () => {
  assert.equal(emoji("감자전"), "🍳");
  assert.equal(emoji("파전"), "🍳");
  assert.equal(emoji("해물부침개"), "🍳");
  assert.equal(emoji("튀김"), "🍳");
  assert.equal(emoji("오징어전"), "🍳");
  // 전복죽은 죽 패턴 우선
  assert.equal(emoji("전복죽"), "🥣");
  // 전복구이: 전은 suffix 아님, 구이 패턴
  assert.equal(emoji("전복구이"), "🍳");
});

test("분류에 해당하지 않는 요리는 AI 이모지 → fallback", () => {
  assert.equal(getDishEmoji("커스텀요리", null, "🫕"), "🫕");
  assert.equal(getDishEmoji("알수없는요리", null, null), "🍽️");
});

test("닭가슴살 조합 우선순위 — 요리 유형이 재료+조리법보다 우선", () => {
  assert.equal(emoji("닭가슴살 파스타"), "🍝");
  assert.equal(emoji("닭가슴살 볶음밥"), "🥘");
  assert.equal(emoji("닭가슴살 샐러드"), "🥗");
  assert.equal(emoji("닭가슴살 구이"), "🍗");
});

test("로제 조합 우선순위", () => {
  assert.equal(emoji("로제파스타"), "🍝");
  assert.equal(emoji("로제떡볶이"), "🥘");
});
