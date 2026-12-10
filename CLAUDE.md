# 밥핏 개발 규칙

## UI 작업 필수 절차

UI를 추가하거나 수정하기 전에 반드시 `DESIGN.md`를 먼저 읽는다.

DESIGN.md에 정의되지 않은 색상·간격·반경 값을 새로 만들지 않는다.
- 색상: `--ds-*` 토큰 또는 shadcn 의미론적 변수(`bg-primary`, `text-muted-foreground` 등)만 사용
- 반경: `rounded-none / xs / sm / md / lg / xl / full` 7개 토큰만 사용
- 간격: Tailwind 기본 스케일 + `px-page-x`, `pb-bottom-bar` (DESIGN.md 정의 토큰)
- 임의의 hex/oklch 하드코딩 금지 (PNG 카드 export용 inline style 제외)

## Storybook 연동 규칙

UI 작업 전에 Storybook MCP(`storybook` 서버)로 기존 컴포넌트를 먼저 확인한다.

새 컴포넌트를 만들면 반드시 같은 위치에 `.stories.tsx` 파일도 함께 만든다.
