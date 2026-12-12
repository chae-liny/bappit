---
version: alpha
name: 밥핏 (Bappit)
description: Korean recipe personalization mobile web app — warm stone palette, clean editorial style
colors:
  primary-text: "#111111"
  secondary-text: "#555555"
  primary: "#363028"
  primary-foreground: "#FAFAF8"
  foreground: "#1E1A14"
  background: "#FFFFFF"
  border: "#E8E4DF"
  muted: "#F7F6F4"
  surface: "#EDEAE7"
  muted-foreground: "#726558"
  subtle-foreground: "#9E8C7C"
  secondary: "#F7F6F4"
  danger: "#E42939"
  danger-subtle: "oklch(0.957 0.028 27.0)"
  danger-foreground: "#FAFAF8"
  warning-subtle: "#FFFBEB"
  warning-fg: "#92400E"
  warning-border: "#FDE68A"
  verdict-essential-bg: "#FEE2E2"
  verdict-essential-fg: "#B91C1C"
  verdict-essential-border: "#FECACA"
  verdict-substitute-bg: "#FEF3C7"
  verdict-substitute-fg: "#92400E"
  verdict-substitute-border: "#FDE68A"
  verdict-optional-bg: "#DCFCE7"
  verdict-optional-fg: "#166534"
  verdict-optional-border: "#BBF7D0"
  verdict-uncertain-bg: "#F3F4F6"
  verdict-uncertain-fg: "#4B5563"
  verdict-uncertain-border: "#E5E7EB"
  verdict-method-bg: "#DBEAFE"
  verdict-method-fg: "#1E40AF"
  verdict-method-border: "#BFDBFE"
typography:
  heading-1:
    fontFamily: Pretendard Variable
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.02em
  heading-2:
    fontFamily: Pretendard Variable
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.01em
  heading-3:
    fontFamily: Pretendard Variable
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.01em
  body-1:
    fontFamily: Pretendard Variable
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: -0.01em
  body-2:
    fontFamily: Pretendard Variable
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: -0.01em
  label:
    fontFamily: Pretendard Variable
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.01em
  caption:
    fontFamily: Pretendard Variable
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0em
  caption-strong:
    fontFamily: Pretendard Variable
    fontSize: 12px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0em
rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  page-x: 20px
  content-max: 448px
  bottom-bar: 72px
components:
  button-brand:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    padding: 16px
    typography: "{typography.heading-3}"
  button-brand-hover:
    backgroundColor: "#4A4237"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: 10px
  button-secondary:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
  button-ghost:
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.xl}"
  button-destructive:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.danger-foreground}"
    rounded: "{rounded.lg}"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: 12px
  badge-essential:
    backgroundColor: "#FEE2E2"
    textColor: "#B91C1C"
  badge-substitute:
    backgroundColor: "#FEF3C7"
    textColor: "#92400E"
  badge-optional:
    backgroundColor: "#DCFCE7"
    textColor: "#166534"
  badge-uncertain:
    backgroundColor: "#F3F4F6"
    textColor: "#4B5563"
  badge-method-change:
    backgroundColor: "#DBEAFE"
    textColor: "#1E40AF"
---

# 밥핏 Design System

## Overview

밥핏(Bappit)은 레시피 사진을 올리면 AI가 재료를 분석하고 사용자 맞춤 레시피 카드를 만들어주는 모바일 웹앱이다.

UI는 **따뜻한 스톤 팔레트**를 중심으로 한다. 오렌지나 강렬한 보조색 없이, 웜 블랙(#363028)과 오프화이트(#FAFAF8) 사이의 톤 대비만으로 계층을 구성한다. 차분하고 신뢰감 있는 인상을 주면서 콘텐츠(레시피 텍스트, 재료 목록)가 전면에 드러나도록 돕는 스타일이다.

타깃 사용자는 모바일에서 레시피 캡처를 자주 저장해두는 한국 사용자다. 모든 화면은 모바일 세로 뷰(최대 너비 448px) 기준으로 설계된다.

## Colors

팔레트는 하나의 웜 스톤 계열로 구성된다. 보조 브랜드 컬러는 없다.

- **Primary-text (#111111):** 텍스트·아이콘 전용. 타이틀·강조 문구에 사용하는 뉴트럴 near-black. 버튼·배경과 무관하다. Tailwind: `text-primary-text`.
- **Secondary-text (#555555):** 텍스트·아이콘 전용. 설명·보조 문구에 사용하는 뉴트럴 중간 그레이. Tailwind: `text-secondary-text`.
- **Primary (#363028):** 거의 검은 웜 브라운. 주요 액션 버튼, 카드 헤더, 번호 뱃지 등 핵심 UI 요소(버튼 배경)에만 사용한다.
- **Foreground (#1E1A14):** 컴포넌트 기본 텍스트값(shadcn 연동). 새 화면에서는 primary-text / secondary-text를 우선 사용한다.
- **Muted (#F7F6F4):** 카드 배경, 비활성 영역, 보조 컨테이너에 사용하는 따뜻한 오프화이트. Tailwind: `bg-muted`.
- **Surface (#EDEAE7):** muted보다 약간 진한 중간 배경. 선택된 행, 인라인 판정 영역 등 경계 없이 구분해야 할 때 사용. Tailwind: `bg-surface`.
- **Muted-foreground (#726558):** 보조 텍스트, 플레이스홀더, 메타 정보에 사용하는 중간 톤. Tailwind: `text-muted-foreground`.
- **Subtle-foreground (#9E8C7C):** 비활성 UI 요소(체크박스 미선택 상태 등) 전용. muted-foreground보다 연하다. Tailwind: `text-subtle-foreground`.
- **Border (#E8E4DF):** 카드 구분선, 입력 필드 테두리, 섹션 분리선. CSS 변수: `--border`. Tailwind: `border-border`.
- **Danger:** 에러 상태, 삭제 액션에만 사용. 빨간 계열. Tailwind: `text-destructive`, `bg-destructive`.
- **Warning (warning-subtle / warning-fg / warning-border):** 비치명적 경고(이미지 내보내기 실패 등). amber 계열 3토큰 세트. Tailwind: `bg-warning-subtle`, `text-warning-fg`, `border-warning-border`.

**예외 — 시맨틱 verdict 뱃지:** 재료 판정 결과(essential·substitute·optional·uncertain·method_change)는 의미를 색으로 전달해야 하므로 amber·red·green·blue·gray 계열을 의도적으로 유지한다. 브랜드 컬러 교체 대상이 아니다.

## Typography

단일 서체 **Pretendard Variable**을 사용한다. 가변 폰트이므로 중간 웨이트(500, 600)를 자유롭게 활용할 수 있다.

| 이름 | CSS 유틸리티 | weight/size | 용도 |
|---|---|---|---|
| Brand | (유틸리티 없음) `text-xl font-black` | 900 / 20px | 앱 이름 "밥핏" 전용. 한 화면에 한 번만. |
| Heading 1 | `type-heading-1` | 700 / 24px | 페이지 주제 타이틀, 메인 슬로건 |
| Heading 2 | `type-heading-2` | 600 / 20px | 섹션 제목, 레시피 카드 타이틀 |
| Heading 3 | `type-heading-3` | 600 / 16px | 서브 섹션, 재료 그룹명 |
| Body 1 | `type-body-1` | 400 / 16px | 긴 설명, 안내 문구 |
| Body 2 | `type-body-2` | 400 / 14px | 재료 항목, 조리 단계 본문 |
| Label | `type-label` | 600 / 14px | 버튼 텍스트, 인라인 레이블 |
| Caption | `type-caption` | 400 / 12px | 출처, 메타 정보, 보조 설명 |
| Caption Strong | `type-caption-strong` | 600 / 12px | 강조 캡션, 파일 형식 안내 |
| Label Caps | (유틸리티 없음) `text-xs font-bold tracking-widest uppercase` | 700 / 12px | 섹션 레이블("재료", "조리 순서") |

한글 fallback 순서: Pretendard Variable → -apple-system → Apple SD Gothic Neo → Noto Sans KR → Malgun Gothic → sans-serif.

## Layout

모바일 싱글 컬럼 레이아웃. 데스크탑 지원은 현재 범위 밖이다.

- 콘텐츠 영역 최대 너비: **448px** (Tailwind `max-w-md`), 가운데 정렬
- 페이지 좌우 패딩: **20px**
- 하단 고정 CTA 바: 높이 **72px**, `position: fixed`, `backdrop-blur` 적용
- 섹션 간 여백 기준: 20px(sm), 32px(lg)
- 카드 내부 패딩: 24px 상하, 24px 좌우

## Icons

아이콘 라이브러리로 **Lucide React**(`lucide-react`)만 사용한다.

- 크기: `w-4 h-4`(16px) 기본, 강조 요소는 `w-5 h-5`(20px)
- 색상: `text-secondary-text`(보조) 또는 `text-foreground`(강조), 맥락에 따라 시맨틱 컬러 사용
- 굵기: 기본 `stroke-width="2"` 유지 (Lucide 기본값)
- 다른 아이콘 라이브러리 혼용 금지

## Elevation & Depth

그림자를 사용하지 않는다. 계층은 세 가지 방법으로만 표현한다:

1. **배경색 대비:** Background(#FFFFFF) ↔ Muted(#F7F6F4) ↔ Border(#E8E4DF)
2. **테두리:** `border border-border` 1px 솔리드
3. **반투명 오버레이:** 스티키 헤더와 하단 바에 `bg-background/95 backdrop-blur-sm` 적용

## Shapes

7가지 공통 Radius 토큰으로 모든 모서리 처리를 관리한다. 임의의 수치를 하드코딩하지 않고 반드시 토큰을 참조한다.

| 토큰 | 값 | 사용 컴포넌트 |
|---|---:|---|
| radius-none | 0px | 모서리 처리가 필요 없는 영역 |
| radius-xs | 4px | 체크박스, 작은 인디케이터 |
| radius-sm | 8px | 배지, 태그 |
| radius-md | 12px | 작은 버튼(sm/xs), 썸네일 |
| radius-lg | 16px | 기본/대형 버튼, 입력창, 선택 영역 |
| radius-xl | 24px | 카드, 모달, 바텀시트, 업로드 영역 |
| radius-full | 9999px | 칩, 원형 아이콘 버튼, 토글 |

**원칙:**
- 컴포넌트의 크기와 역할이 같으면 Radius도 같다. 중요도에 따라 다르게 적용하지 않는다.
- 중첩된 컨테이너는 외부보다 내부 Radius를 작게 설정한다 (예: 카드 radius-xl → 내부 메모 박스 radius-lg).
- radius-full은 원형 또는 알약형 컴포넌트에만 사용한다.
- 상태 변화(hover, active, focus, disabled)에 따라 Radius가 달라지지 않는다.

## Components

### Button

세 개의 주요 variant를 사용한다.

**Brand:** Primary 배경, Primary-foreground 텍스트, `rounded-lg`(16px) 형태. 한 화면의 가장 중요한 단일 액션에만 사용. 하단 고정 CTA 영역의 메인 버튼이 여기 해당한다.

**Outline:** 투명 배경, Border 테두리, muted-foreground 텍스트. 같은 영역에서 Brand 버튼 아래에 나란히 배치하는 보조 액션(예: "다른 레시피 확인하기")에 사용한다.

**Ghost/Secondary:** Muted 배경, hover 시 Border 배경. 목록 행 내 인라인 편집 버튼처럼 주변에 묻히는 약한 액션에 사용한다.

### Badge

Verdict 판정 결과는 다섯 가지 의미 색상을 유지한다:

- **Essential (못 먹어요):** red-100 / red-700 — 대체 불가 필수 제외
- **Substitute (대체 가능):** amber-100 / amber-700 — 다른 재료로 교체
- **Optional (생략 가능):** green-100 / green-700 — 없어도 됨
- **Uncertain (판단 불가):** gray-100 / gray-600 — 대체·생략 여부 불명
- **Method Change (조리법 변경):** blue-100 / blue-800 — 도구·조리법 변경으로 해결

### Input

Border 1px, `rounded-lg`, `h-9` 기본 높이, `px-3 py-1` 패딩. Focus 상태에서 ring(`--ring` 토큰) 3px 표시. Textarea도 동일 스타일(`rounded-lg`, `px-3 py-3`, auto-height).

### Recipe Card

PNG 내보내기 대상이 되는 카드는 Tailwind 클래스 대신 인라인 `style`로 색상을 지정한다(html2canvas 렌더링 호환). 배경 `#FAFAF9`, 구분선 `#E8E4DF`, 섹션 레이블/번호 `#363028`.

## Do's and Don'ts

- **Do** Brand 버튼(`variant="brand"`)은 한 화면에 하나만 배치한다. 같은 화면에 두 개의 primary 액션이 필요하면 하나를 outline으로 낮춘다.
- **Don't** Verdict 판정 뱃지(amber·red·green)를 primary/muted 계열로 교체하지 않는다. 색이 의미를 전달하는 유일한 시맨틱 컬러다.
- **Do** 모든 텍스트–배경 조합에서 WCAG AA 대비율(일반 텍스트 4.5:1, 큰 텍스트 3:1)을 준수한다. Primary(#363028)를 Background(#FFFFFF) 위에 올리면 약 14:1로 충족한다.
- **Don't** 하단 고정 CTA 바 외부에 Brand 버튼을 중복 배치하지 않는다. 스크롤 중인 본문 안에 같은 액션의 버튼을 한 번 더 넣지 않는다.
- **Do** 재료 목록, 조리 단계처럼 반복 아이템이 많은 뷰에서는 Label Caps(`text-xs font-bold tracking-widest uppercase`)로 섹션을 먼저 선언하고 목록을 시작한다.
