---
version: alpha
name: 밥핏 (Bappit)
description: Korean recipe personalization mobile web app — clean neutral gray palette, editorial style
colors:
  bg-layer-default: "#FFFFFF"
  bg-neutral-muted: "#F2F2F2"
  bg-neutral-weak: "#E9E9E9"
  bg-neutral-solid: "#D4D4D4"
  bg-layer-overlay: "#000000"
  fg-neutral: "#171717"
  fg-neutral-muted: "#555555"
  fg-neutral-subtle: "#6F6F6F"
  fg-on-brand-solid: "#FFFFFF"
  stroke-neutral-muted: "#E9E9E9"
  stroke-focus-ring: "#6F6F6F"
  bg-brand-solid: "#171717"
  bg-brand-solid-pressed: "#000000"
  bg-brand-weak: "#FFF8D6"
  stroke-brand-solid: "#171717"
  bg-positive-weak: "#EAF5E5"
  fg-positive-contrast: "#3D522D"
  bg-warning-weak: "#FFF8D6"
  fg-warning-contrast: "#605224"
  bg-critical-weak: "#FCE8E5"
  fg-critical-contrast: "#693C39"
  stroke-critical: "#FF4242"
  bg-informative-weak: "#E8F3FC"
  fg-informative-contrast: "#2F4D6C"
  bg-layer-basement: "#F2F2F2"
  bg-layer-floating: "#FFFFFF"
  fg-on-layer-overlay: "#FFFFFF"
  stroke-neutral-weak: "#6F6F6F"
typography:
  title-1:
    fontFamily: Pretendard Variable
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.02em
  heading-1:
    fontFamily: Pretendard Variable
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.01em
  heading-2:
    fontFamily: Pretendard Variable
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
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
shadows:
  bottom:   "0 -4px 16px 0 rgba(0,0,0,0.08)"
  floating: "0 4px 16px 0 rgba(0,0,0,0.12)"
  overlay:  "0 8px 32px 0 rgba(0,0,0,0.16)"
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
  page-x: 24px
  content-max: 448px
  bottom-bar: 72px
components:
  button-brand:
    backgroundColor: "{colors.bg-brand-solid}"
    textColor: "{colors.fg-on-brand-solid}"
    rounded: "{rounded.lg}"
    padding: 16px
    typography: "{typography.heading-3}"
  button-brand-hover:
    backgroundColor: "{colors.bg-brand-solid-pressed}
  button-secondary:
    backgroundColor: "{colors.bg-neutral-muted}"
    textColor: "{colors.fg-neutral}"
    rounded: "{rounded.lg}"
  button-ghost:
    textColor: "{colors.fg-neutral-subtle}"
    rounded: "{rounded.xl}"
  button-destructive:
    backgroundColor: "{colors.bg-critical-weak}"
    textColor: "{colors.fg-critical-contrast}"
    rounded: "{rounded.lg}"
  input:
    backgroundColor: "{colors.bg-layer-default}"
    textColor: "{colors.fg-neutral}"
    rounded: "{rounded.lg}"
    padding: 12px
  badge-essential:
    backgroundColor: "{colors.bg-critical-weak}"
    textColor: "{colors.fg-critical-contrast}"
  badge-substitute:
    backgroundColor: "{colors.bg-warning-weak}"
    textColor: "{colors.fg-warning-contrast}"
  badge-optional:
    backgroundColor: "{colors.bg-positive-weak}"
    textColor: "{colors.fg-positive-contrast}"
  badge-uncertain:
    backgroundColor: "{colors.bg-neutral-muted}"
    textColor: "{colors.fg-neutral}"
  badge-method-change:
    backgroundColor: "{colors.bg-informative-weak}"
    textColor: "{colors.fg-informative-contrast}"
---

# 밥핏 Design System

## Overview

밥핏(Bappit)은 레시피 사진을 올리면 AI가 재료를 분석하고 사용자 맞춤 레시피 카드를 만들어주는 모바일 웹앱이다.

UI는 **뉴트럴 그레이 팔레트**를 중심으로 한다. 오렌지나 강렬한 보조색 없이, 뉴트럴 블랙(#171717)과 화이트(#FFFFFF) 사이의 톤 대비만으로 계층을 구성한다. 차분하고 신뢰감 있는 인상을 주면서 콘텐츠(레시피 텍스트, 재료 목록)가 전면에 드러나도록 돕는 스타일이다.

타깃 사용자는 모바일에서 레시피 캡처를 자주 저장해두는 한국 사용자다. 모든 화면은 모바일 세로 뷰(최대 너비 448px) 기준으로 설계된다.

## Colors

팔레트는 2레이어 토큰 구조(Atomic Palette → Semantic Token)로 구성된다. 포인트 컬러로 **Butter (#FFF8D6)** 한 가지를 사용한다.

### Atomic Palette 변경 전후

| 단계 | Amber | Green | Red | Blue |
|---|---|---|---|---|
| 100 | #FFFBEB → #FFF8D6 | #DCFCE7 → #EAF5E5 | #FDE8E8 → #FCE8E5 | #DBEAFE → #E8F3FC |
| 200 | #FEF3C7 → #F4E9B6 | #BBF7D0 → #D8EFCB | #FEE2E2 → #FFD9D6 | #BFDBFE → #D6E8FA |
| 300 | #FDE68A → #E8D990 | #86EFAC → #B9D3A7 | #FECACA → #F1B9B4 | #93C5FD → #AACDF3 |
| 400 | #FCD34D → #D6C66D | #4ADE80 → #9AB985 | #F87171 → #DC9A94 | #60A5FA → #88B2DF |
| 500 | #FBBF24 → #C0AD52 | #22C55E → #7EA067 | #EF4444 → #C47E78 | #3B82F6 → #6A98C8 |
| 600 | #D97706 → #A38F40 | #16A34A → #66854F | #E42939 → #A76660 | #2563EB → #527EAC |
| 700 | #B45309 → #827032 | #15803D → #506B3D | #B91C1C → #88504B | #1D4ED8 → #3F658C |
| 800 | #92400E → #605224 | #166534 → #3D522D | #991B1B → #693C39 | #1E40AF → #2F4D6C |
| 900 | #78350F → #3A3414 | #14532D → #2A3A1E | #7F1D1D → #4B2A27 | #1E3A8A → #20364D |

동일 단계는 OKLCH의 명도와 채도를 맞춘다. Amber 100은 Butter Yellow `#FFF8D6`를 사용하며 Gray는 기존 값을 유지한다. Red에는 Textarea 오류 테두리 전용 `palette-red-vivid` (`#FF4242`)를 별도로 둔다. 기존 Red 100–900의 HEX는 유지한다. Tailwind 유틸리티는 `bg-palette-amber-100`처럼 `palette-{계열}-{단계}`를 참조한다.

### Semantic Color 네이밍

`{property}-{role}-{variant}-{state}`를 사용한다. 역할만으로 목적이 명확하면 Variant를 생략하고 기본 상태에는 State를 붙이지 않는다. [SEED의 역할 기반 컬러 가이드](https://seed-design.io/foundations/color/color-role)에서 전경·배경·외곽선과 사용 맥락을 분리하는 방식을 참고했다.

- **Property** — fg · 텍스트와 아이콘 / bg · 배경 / stroke · 외곽선, 구분선, 포커스
- **Role** — layer · 화면 계층과 오버레이 / neutral · 일반 UI / brand · 브랜드 / positive · 긍정 / warning · 주의 / critical · 오류 / informative · 정보
- **Variant** — solid · 강한 채움 또는 외곽선 / weak · 약한 채움 또는 외곽선 / muted · 보조 콘텐츠와 영역 / subtle · 낮은 위계 또는 미세 경계 / contrast · 상태 배경에서 읽기 쉬운 전경
- **State** — pressed · 눌림 / focused · 포커스 / disabled · 비활성. 기본 상태는 생략한다. 현재 포커스 표시는 목적 기반 stroke-focus-ring을 사용하고, 비활성은 컴포넌트 opacity로 표현한다.
- **Layer 및 on-** — basement · 기반 / default · 일반 표면 / floating · 떠 있는 표면. on-은 전경과 그 전경이 놓이는 배경을 연결한다.

Tailwind는 CSS 컬러 이름 앞에 적용 속성 접두사를 붙인다. 예를 들어 `bg-warning-weak`의 배경 유틸리티는 `bg-bg-warning-weak`이다. 기본 배경과 플로팅 배경은 같은 흰색이어도 서로 다른 층으로 유지한다. Butter 포인트와 경고 배경은 같은 Amber 100을 별도로 참조한다.

### 사용 중인 역할과 참조

#### Layer

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-layer-default` | Background | `palette-gray-00` | `#FFFFFF` | `bg-bg-layer-default` | 앱 셸, 재료 판정 카드·하단 고정 CTA, 레시피 카드 화면·헤더·하단 고정 CTA, 텍스트 입력 화면 |
| `bg-layer-overlay` | Background | `palette-gray-900` | `#000000` | `bg-bg-layer-overlay` | 이미지 미리보기 및 다이얼로그 스크림 |
| `bg-layer-basement` | Background | `palette-gray-100` | `#F2F2F2` | `bg-bg-layer-basement` | 재료 확인 화면의 선택 재료 요약·카드 그룹 배경 |
| `bg-layer-floating` | Background | `palette-gray-00` | `#FFFFFF` | `bg-bg-layer-floating` | 재료 선택 다이얼로그·서비스 토스트 표면 |
| `fg-on-layer-overlay` | Foreground | `palette-gray-00` | `#FFFFFF` | `text-fg-on-layer-overlay` | 이미지 뷰어의 닫기·페이지 이동·로딩 아이콘 |

#### Neutral

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-neutral-muted` | Background | `palette-gray-100` | `#F2F2F2` | `bg-bg-neutral-muted` | 홈 예시·안내, 재료 칩 기본 상태, 대체재 선택, 조리 순번, 판단 불가 배지 |
| `bg-neutral-weak` | Background | `palette-gray-200` | `#E9E9E9` | `bg-bg-neutral-weak` | 선택 행, 레시피 탭 및 입력 배경 |
| `bg-neutral-solid` | Background | `palette-gray-300` | `#D4D4D4` | `bg-bg-neutral-solid` | 레시피 하단의 재료 선택 바꾸기, 다른 레시피 올리기, 기존 레시피대로 정리하기 버튼 |
| `fg-neutral` | Foreground | `palette-gray-800` | `#171717` | `text-fg-neutral` | 본문, 타이틀, 주요 아이콘 |
| `fg-neutral-muted` | Foreground | `palette-gray-600` | `#555555` | `text-fg-neutral-muted` | 보조 설명, 변경 사항 카드의 레이블 및 조리 안내 |
| `fg-neutral-subtle` | Foreground | `palette-gray-500` | `#6F6F6F` | `text-fg-neutral-subtle` | 흰색·Gray 100 표면의 재료 수량, 레시피 메타데이터, 안내 |
| `stroke-neutral-muted` | Stroke | `palette-gray-200` | `#E9E9E9` | `border-stroke-neutral-muted` | 레시피 카드 섹션, 변경 사항 카드, 하단 CTA 영역 구분 |
| `stroke-focus-ring` | Stroke | `palette-gray-500` | `#6F6F6F` | `border-stroke-focus-ring` | Button, 입력 요소, 재료 칩 및 대체재 선택의 키보드 포커스 |
| `stroke-neutral-weak` | Stroke | `palette-gray-500` | `#6F6F6F` | `border-stroke-neutral-weak` | 텍스트 입력과 아웃라인 버튼 식별 외곽선 |

#### Brand

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `fg-on-brand-solid` | Foreground | `palette-gray-00` | `#FFFFFF` | `text-fg-on-brand-solid` | 브랜드 CTA·로딩 아이콘, 선택 재료 칩 및 홈 업로드 아이콘 |
| `bg-brand-solid` | Background | `palette-gray-800` | `#171717` | `bg-bg-brand-solid` | 브랜드 CTA |
| `bg-brand-solid-pressed` | Background | `palette-gray-900` | `#000000` | `bg-bg-brand-solid-pressed` | 브랜드 CTA 누름 |
| `bg-brand-weak` | Background | `palette-amber-100` | `#FFF8D6` | `bg-bg-brand-weak` | Butter 브랜드 포인트 |
| `stroke-brand-solid` | Stroke | `palette-gray-800` | `#171717` | `border-stroke-brand-solid` | 선택 컨트롤 및 Textarea 포커스 테두리 |

#### Positive

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-positive-weak` | Background | `palette-green-100` | `#EAF5E5` | `bg-bg-positive-weak` | 없어도 무방 배경 |
| `fg-positive-contrast` | Foreground | `palette-green-800` | `#3D522D` | `text-fg-positive-contrast` | 없어도 무방 텍스트 |

#### Warning

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-warning-weak` | Background | `palette-amber-100` | `#FFF8D6` | `bg-bg-warning-weak` | 대체 가능 배경 |
| `fg-warning-contrast` | Foreground | `palette-amber-800` | `#605224` | `text-fg-warning-contrast` | 대체 가능 텍스트 |

#### Critical

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-critical-weak` | Background | `palette-red-100` | `#FCE8E5` | `bg-bg-critical-weak` | 필수 재료 배지와 이미지 저장 오류 안내 배경 |
| `fg-critical-contrast` | Foreground | `palette-red-800` | `#693C39` | `text-fg-critical-contrast` | 필수 재료 텍스트, 이미지 저장 오류 문구 및 실패 토스트 아이콘 |
| `stroke-critical` | Stroke | `palette-red-vivid` | `#FF4242` | `border-stroke-critical` | Textarea 오류 상태 테두리 |

#### Informative

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-informative-weak` | Background | `palette-blue-100` | `#E8F3FC` | `bg-bg-informative-weak` | 조리법 변경 배경 |
| `fg-informative-contrast` | Foreground | `palette-blue-800` | `#2F4D6C` | `text-fg-informative-contrast` | 조리법 변경 텍스트 |

### 마이그레이션 및 정리

이전 개편에서 37개를 33개로 정리했다. 아래 표는 이름 변경, 분리, 삭제를 기록한다. 표에 없는 기존 토큰은 유지했다.

| 이전 | 이후 |
|---|---|
| `bg-layer-solid` | `bg-layer-default` / 플로팅 표면은 `bg-layer-floating` |
| `bg-layer-muted` | `bg-neutral-muted` / 화면 기반은 `bg-layer-basement` |
| `bg-layer-solid-muted` | `bg-neutral-weak` |
| `bg-layer-inverted` | `bg-layer-overlay` |
| `fg-neutral-solid` | `fg-neutral` |
| `fg-neutral-weak` | `fg-neutral-subtle` |
| `fg-neutral-inverted` | `fg-on-brand-solid` / 뷰어에서는 `fg-on-layer-overlay` |
| `stroke-neutral-solid-focused` | `stroke-focus-ring` |
| `bg-brand-subtle` | `bg-brand-weak` |
| `fg-warning-muted` | 이미지 저장 오류 문구는 `fg-critical-contrast`로 이전 |
| 오류 아이콘의 `fg-critical` | `fg-critical-contrast`로 통합 |
| `fg-positive-solid-muted` | `fg-positive-muted`로 통합 |
| `bg-positive-subtle` | `bg-positive-weak` |
| `fg-positive-solid` | `fg-positive-contrast` |
| `bg-warning-subtle` | `bg-warning-weak` |
| `fg-warning-solid` | `fg-warning-contrast` |
| `stroke-warning-subtle` → `stroke-warning-weak` | 삭제. 대체 가능 배지는 테두리 없이 표시하고, 이미지 저장 오류 안내는 `bg-critical-weak`를 사용 |
| `bg-critical-subtle` | `bg-critical-weak` |
| `fg-critical-solid` | `fg-critical-contrast` |
| `bg-informative-subtle` | `bg-informative-weak` |
| `fg-informative-solid` | `fg-informative-contrast` |
| `stroke-neutral-muted` | 섹션은 유지 / 입력과 아웃라인 버튼은 `stroke-neutral-weak` |
| `bg-positive-muted` | 삭제. 요약 카드 배경은 실제 사용 중인 `bg-brand-weak` |
| `stroke-neutral-subtle` | 삭제. 기존 판단 불가 데모 테두리만 참조. 반복 행의 구분선이 생길 때 정의 |
| `stroke-positive-subtle`, `stroke-critical-subtle`, `stroke-informative-subtle` | 삭제. 해당 서비스 배지는 테두리가 없음 |
| `bg-critical-muted`, `bg-critical-contrast`, `stroke-critical-contrast` | 삭제. 미사용 예제의 전용 강조값을 기존 Critical 약한 배경과 공통 포커스 표시로 통합 |

Semantic Token은 이전 정리에서 29개에서 26개로 줄었고, Textarea 오류 테두리용 `stroke-critical` 추가 후 27개다. 앱과 Storybook은 각 Role 안에서 Foreground → Background → Stroke 순으로 사용 중인 그룹만 표시한다.

| 통합한 토큰 | 유지한 토큰 | 이유 |
|---|---|---|
| `bg-neutral-subtle` | `bg-neutral-muted` | 판단 불가 배경에 기존 Gray 100을 사용한다. 배경은 `#F3F4F6`에서 `#F5F5F5`로 조정되며 중복 Primitive를 제거한다. |
| `fg-positive` | `fg-positive-muted` | 요약 카드의 레이블과 조리 안내를 같은 보조 텍스트 색으로 맞춘다. 레이블 굵기와 크기로 위계를 유지한다. |

변경 사항 카드는 결과를 설명하는 보조 영역이다. 레이블과 조리 안내는 `fg-positive-muted`에서 `fg-neutral-muted`(Gray 600)로, 내부 구분선은 `stroke-positive-muted`에서 `stroke-neutral-muted`(Gray 200)로 통합했다. 긍정 판정 배지는 `fg-positive-contrast`를 사용한다.

`palette-recipe-summary-detail`과 `palette-recipe-summary-divider`를 제거했다. Primitive는 Gray·Amber·Green·Red·Blue의 계열과 밝기 단계로 정의하며, 기존 46개 단계형 HEX를 유지한다. Textarea 오류 테두리에는 Red 계열의 별도 `palette-red-vivid`를 사용한다.

기존 붉은 오류색 `#E42939`는 흰색 위에서 4.49:1로 일반 텍스트 기준 4.5:1 미만이다. 오류 문구와 토스트 아이콘, 필수 배지는 Red 800의 `fg-critical-contrast`를 사용한다. 입력·아웃라인 외곽선과 포커스는 Gray 500을 쓴다. Gray 200 위 캡션은 Gray 600을 쓴다. 카드 외곽선과 섹션 구분선은 기존 옅은 색을 유지한다.

## Typography

단일 서체 **Pretendard Variable**을 사용한다. 가변 폰트이므로 중간 웨이트(500, 600)를 자유롭게 활용할 수 있다.

| 이름 | CSS 유틸리티 | weight/size | 용도 |
|---|---|---|---|
| Brand | (유틸리티 없음) `text-xl font-black` | 900 / 20px | 앱 이름 "밥핏" 전용. 한 화면에 한 번만. |
| Title 1 | `type-title-1` | 700 / 24px | 페이지 주제 타이틀, 메인 슬로건 |
| Heading 1 | `type-heading-1` | 600 / 20px | 섹션 제목, 레시피 카드 타이틀 |
| Heading 2 | `type-heading-2` | 600 / 18px | 카드 서브타이틀, 모달 제목, 중간 계층 헤딩 |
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
- 페이지 좌우 패딩: **24px**
- 하단 고정 CTA 바: 상하좌우 패딩 **24px**, `position: fixed`, `backdrop-blur` 적용
- 섹션 간 여백 기준: 20px(sm), 32px(lg)
- 카드 내부 패딩: 24px 상하, 24px 좌우

## Icons

아이콘 라이브러리로 **Lucide React**(`lucide-react`)만 사용한다.

- 크기: `w-4 h-4`(16px) 기본, 강조 요소는 `w-5 h-5`(20px)
- 색상: `text-fg-neutral`(강조) / `text-fg-neutral-muted`(보조) / `text-fg-neutral-subtle`(낮은 중요도 보조 아이콘) / `text-fg-neutral`(shadcn 연동), 맥락에 따라 시맨틱 컬러 사용
- 굵기: 기본 `stroke-width="2"` 유지 (Lucide 기본값)
- 다른 아이콘 라이브러리 혼용 금지

## Shadow Foundation

### Shadow Tokens

기반 색상: `palette-gray-900` (#000000) · 각 토큰의 Opacity로 강도 조절 · 임의 hex 하드코딩 금지

| Token | CSS Variable | X | Y | Blur | Spread | Opacity | 사용 목적 |
|---|---|---|---|---|---|---|---|
| shadow-bottom | `--shadow-bottom` | 0 | -4px | 16px | 0 | 8% | 하단 고정 CTA 영역 |
| shadow-recipe-card | `--shadow-recipe-card` | 0 | 2px | 12px | 0 | 10% | 흰색 화면 위 레시피 카드 |
| shadow-floating | `--shadow-floating` | 0 | 4px | 16px | 0 | 12% | 토스트 및 플로팅 요소 |
| shadow-overlay | `--shadow-overlay` | 0 | 8px | 32px | 0 | 16% | 모달 및 다이얼로그 |

### 사용 기준

- **shadow-bottom:** 하단 고정 CTA 컨테이너(`fixed bottom-0 …`) — 본문과 하단 영역을 자연스럽게 구분
- **shadow-recipe-card:** 흰색 화면 위 레시피 카드의 외부 래퍼에 적용한다. 이미지 저장 대상에는 포함하지 않는다.
- **shadow-floating:** `<Toaster>` 및 플로팅 요소
- **shadow-overlay:** `<DialogContent>` (모달 및 다이얼로그)
- 레시피 카드 외 일반 카드, 버튼, 칩, 상단 헤더에는 적용하지 않는다
- 개별 버튼이 아닌 하단 영역 **전체 컨테이너**에 적용
- 재료 확인, 레시피 카드, 텍스트 입력의 하단 고정 CTA 컨테이너에는 상단 Stroke 대신 `shadow-bottom`을 사용한다. 버튼 자체의 테두리는 버튼 Variant를 따른다.

### Elevation 계층 표현 방식

1. **배경색 대비:** Background(#FFFFFF) ↔ Muted(#F2F2F2) ↔ Border(#E9E9E9)
2. **테두리:** `border border-stroke-neutral-muted` 1px 솔리드 (섹션). 입력·아웃라인 컨트롤은 `stroke-neutral-weak`
3. **Shadow:** 위 토큰 4종 — 하단 고정 영역, 레시피 카드 및 플로팅 요소에 사용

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

주요 Button variant는 Brand, Secondary, Ghost다.

**Brand:** Primary 배경, Primary-foreground 텍스트, `rounded-lg`(16px) 형태. 한 화면의 가장 중요한 단일 액션에만 사용. 하단 고정 CTA 영역의 메인 버튼이 여기 해당한다.

**Secondary:** `bg-neutral-muted` 배경과 `fg-neutral` 텍스트를 사용한다. Primary CTA와 함께 배치하는 보조 액션에 사용한다.

**Ghost:** 배경을 채우지 않는 낮은 강조도의 액션에 사용한다.

### Spinner 및 Loading

- 공통 컴포넌트: `components/ui/spinner.tsx` (shadcn/ui 공식 Spinner).
- Lucide `LoaderCircle`, `animate-spin`, 기본 `size-4`(16px). `currentColor`로 부모 Foreground를 상속한다.
- CTA: 공통 `Button`의 `loading` / `loadingText` 사용. Spinner 20px + 텍스트, `gap-2`(8px), 그룹 중앙 정렬, `fg-inverse`, 기존 블랙 배경 유지.
- 로딩 버튼은 disabled로 중복 클릭을 막고 `disabled:opacity-100`으로 흐려지지 않게 한다. 기존 너비·높이·위치는 유지한다. 일반 disabled는 기존 opacity를 유지한다.
- 문구: 맞춤 정리 `정리 중…`, 이미지 저장 `이미지 저장 중…`. 실제 작업 상태에 연결하고 완료·실패 시 해제한다.
- Toast: `components/ui/sonner.tsx` 공통 Toaster의 loading 아이콘에 20px Spinner와 `text-fg-neutral`를 적용한다. 기존 문구·간격·배경·패딩·반경·shadow·위치를 유지한다.
- 서비스·디자인 시스템·Storybook에서 동일한 Spinner, Button, Toaster를 참조한다.

### Badge

| 재료 판정 | 배경 | 텍스트 |
|---|---|---|
| 없어도 무방 | `bg-positive-weak` | `fg-positive-contrast` |
| 대체 가능 | `bg-warning-weak` | `fg-warning-contrast` |
| 필수 재료 | `bg-critical-weak` | `fg-critical-contrast` |
| 대체재 필요 | `bg-critical-weak` | `fg-critical-contrast` |
| 조리법 변경 | `bg-informative-weak` | `fg-informative-contrast` |

판단 불가는 `bg-neutral-muted`과 `fg-neutral`을 사용한다. 네 상태 배지의 텍스트 대비는 9.73:1 이상이다.

### Ingredient Chip

재료 선택 화면에서 각 재료를 나타내는 토글 칩이다. `IngredientChip` 컴포넌트를 사용한다. 선택한 재료 상세 영역은 `bg-layer-basement`, 각 재료 판정 카드는 `bg-layer-default` 표면에 표시한다. 하단 고정 CTA 컨테이너도 `bg-layer-default`를 사용한다.

- **크기 고정 원칙:** 선택(Selected) / 미선택(Default) 양쪽에 `border border-transparent`를 항상 적용한다. border를 한쪽 상태에만 넣으면 선택 시 width가 2px 증가하는 레이아웃 쉬프트가 발생한다.
- **상태별 변경 항목:** 배경색·텍스트 컬러만 전환한다. padding, font-size, font-weight, line-height, border-width, 크기 관련 transform은 불변.
- **Default:** `bg-bg-neutral-muted border border-transparent text-fg-neutral` — 연한 그레이 배경
- **Selected:** `bg-bg-brand-solid border border-transparent text-fg-on-brand-solid` — 브랜드 배경
- **수량 텍스트:** `type-body-2` (14px/400). Default → `text-fg-neutral-muted`, Selected → `text-fg-on-brand-solid/70`

### SelectionButtonGroup

대체 재료 카드(VerdictCard) 하단에서 "있어요 / 없어요" 보유 여부를 묻는 라디오 그룹 버튼이다. `components/ui/selection-button-group.tsx`의 `<SelectionButtonGroup>` 컴포넌트를 사용한다.

- **레이아웃:** `flex gap-2`, 각 버튼 `flex-1` (1:1 비율 균등 분할)
- **높이:** `h-10` (40px)
- **반경:** `rounded-md` (12px)
- **아이콘 크기:** `w-5 h-5` (20px), `strokeWidth={2}`, 선택 여부와 무관하게 항상 표시
- **아이콘 색상:** 모노크롬 — 상태별 텍스트 컬러를 그대로 따름 (green/red 없음)
- **타이포그래피:** `type-label`

**상태별 색상 (Stroke 방식):**

| 상태 | 배경 | 테두리 | 텍스트·아이콘 |
|---|---|---|---|
| Default (미선택) | `bg-bg-neutral-muted` | 없음 | `text-fg-neutral-muted` (#555555) |
| Selected (선택됨) | `bg-bg-layer-default` (#FFFFFF) | `stroke-brand-solid` Inside 2px | `text-fg-neutral` (#171717) |
| Pressed (누르는 순간) | 선택 상태는 흰색 유지, 미선택은 `bg-bg-neutral-muted/70` | 선택 상태의 Stroke 유지 | 선택 상태에 따라 유지 |

**레이아웃 시프트 방지:** 선택 상태는 안쪽 2px Stroke를 사용해 버튼 크기와 내부 콘텐츠 위치를 유지한다.

**인터랙션 규칙:**
- 라디오 그룹 시맨틱(`role="radiogroup"` / `role="radio"` / `aria-checked`)
- 같은 버튼을 다시 누르면 선택 해제 → `null` 반환 (토글 디셀렉트)
- 다른 버튼을 선택하면 기존 선택 자동 해제

**컨텍스트 연동 — 취소선:**
- VerdictCard 헤더의 기존 재료 `type-heading-3` 텍스트와 수량은, `substitute_have` / `substitute_omitted` / `optional` / `optional_fallback` / `method_change` / `method_change_fallback` 상태에서 `line-through text-fg-neutral-subtle`로 처리된다. `substitute_required`에서는 원래 재료를 취소선 없이 표시한다.
- 배지와 취소선의 역할 분리: 배지는 AI의 재료 판정 결과를 표시하고, 취소선은 사용자의 '있어요' 선택 상태를 표시한다. '있어요'를 선택해도 배지는 '대체 가능'을 유지한다.
- `substitute_omitted`, `substitute_required`, `substitute_uncertain`에서는 추천 대체 재료를 보조 Foreground로 표시하고, 보유 선택을 유지해 응답을 변경할 수 있게 한다.
- `substitute_omitted`는 생략 안내를, `substitute_required`는 대체재가 필요한 이유를 표시한다. 둘 다 원래 대체 설명을 반복하지 않는다.

### Ingredient substitution decisions

최초 레시피 분석은 `substitute_info.judgement`와 `can_omit`을 별도로 판정한다. `can_omit: null`은 생략 가능 여부를 판단할 수 없다는 뜻이며 자동 생략하지 않는다. `omit_note`는 생략 이유와 예상되는 맛·식감 변화를, `importance_reason`은 해당 레시피 안에서 재료가 맡는 역할과 필요한 경우 생략할 수 없는 이유를 담는다.

| 보유 응답 | `can_omit` | 최종 상태 | 맞춤 레시피 |
|---|---|---|---|
| 미확인 | any | 대체 가능 / Disabled CTA | 생성 차단 |
| 있어요 | any | 대체 가능 | 대체재 적용 |
| 없어요 | `true` | 없어도 무방 | 원재료 생략 |
| 없어요 | `false` | 대체재 필요 | 생성 차단 |
| 없어요 | `null` 또는 누락 | 판단 불가 | 생성 차단 |

필수·미해결·판단 불가 재료가 하나라도 있으면 맞춤 레시피 CTA를 숨기고, 기존 레시피 CTA만 Primary로 표시한다. 확인이 끝나지 않은 대체재만 있을 때는 두 CTA를 표시하고 맞춤 레시피 CTA를 Disabled 처리한다.

### Input

Input은 `stroke-neutral-weak` 1px, `rounded-lg`, `h-9` 기본 높이, `px-3 py-1` 패딩을 사용하고 Focus 상태에서 ring(`--stroke-focus-ring` 토큰) 3px을 표시한다. Textarea의 기본 테두리는 `stroke-neutral-muted` 1px이며 `rounded-lg`, `px-3 py-3`, auto-height를 사용한다. Textarea의 Focus 테두리는 `stroke-brand-solid` 2px을 사용하고 별도 링은 표시하지 않는다. Focus 시 내부 패딩을 1px 줄여 입력 내용의 위치를 유지한다. `aria-invalid` 오류 상태에서는 `stroke-critical`을 테두리에 적용하며, 포커스 중에도 오류색을 유지한다.

### Recipe Card

레시피 카드 섹션은 `stroke-neutral-muted`를 사용하는 1px Solid Line으로 구분한다. 카드와 동일한 DOM을 이미지로 저장하므로 저장 결과에도 같은 구분선이 적용된다.

레시피 카드 바로 아래의 `RecipeFeedback`은 카드 외부 스크롤 영역에 둔다. 영역은 `bg-layer-default`, 24px 패딩, Shadow 없음이다. 질문은 `fg-neutral`, 평가 버튼은 44px 높이·8px 간격이며 기본 상태에 `bg-neutral-muted`와 `fg-neutral-muted`를 쓴다. 선택 상태는 흰색 `bg-layer-default`, `fg-neutral`, `stroke-brand-solid`의 Inside 2px Stroke를 사용하며 크기는 바뀌지 않는다. 질문과 버튼은 16px, 버튼과 의견 입력창은 12px 간격이다. 입력창은 `bg-layer-default`, `stroke-neutral-muted`, `fg-neutral-subtle` Placeholder를 사용하고 활성화 시 `stroke-brand-solid` 2px 테두리만 표시한다. 위쪽 화살표 보내기 버튼은 입력창 안쪽 오른쪽 아래에 배치한다. 기본 높이에서 버튼 위아래 여백은 각각 10px이며, 입력 텍스트가 겹치지 않도록 오른쪽 패딩을 확보한다. 평가 선택 후 공백을 제외한 의견이 1자 이상이면 보내기 버튼에 `bg-brand-solid`와 `fg-on-brand-solid`를 적용하고, 누를 때 `bg-brand-solid-pressed`를 사용한다. 빈 입력·공백만 있는 입력·전송 중에는 `bg-neutral-muted`와 기존 비활성 아이콘 스타일을 사용한다. 피드백은 이미지 저장 대상에 포함하지 않는다. 전송 연결 전에는 완료 문구를 표시하지 않으며, 실제 전송 성공 응답이 있을 때만 감사 문구를 표시한다.

PNG 내보내기 대상이 되는 카드는 Tailwind 클래스 대신 인라인 `style`로 색상을 지정한다(html2canvas 렌더링 호환). 배경 `#F2F2F2`, 구분선 `#E9E9E9`, 섹션 레이블/번호 `#3D3D3D`.

## Do's and Don'ts

- **Do** Brand 버튼(`variant="brand"`)은 한 화면에 하나만 배치한다. 같은 화면에 두 개의 primary 액션이 필요하면 하나를 Secondary(`variant="secondary"`)로 낮춘다.
- **Don't** Verdict 판정 뱃지(amber·red·green)를 primary/muted 계열로 교체하지 않는다. 색이 의미를 전달하는 유일한 시맨틱 컬러다.
- **Do** 모든 텍스트–배경 조합에서 WCAG AA 대비율(일반 텍스트 4.5:1, 큰 텍스트 3:1)을 준수한다. `fg-neutral`와 `bg-layer-default`의 대비는 약 17.93:1이다.
- **Don't** 하단 고정 CTA 바 외부에 Brand 버튼을 중복 배치하지 않는다. 스크롤 중인 본문 안에 같은 액션의 버튼을 한 번 더 넣지 않는다.
- **Do** 재료 목록, 조리 단계처럼 반복 아이템이 많은 뷰에서는 Label Caps(`text-xs font-bold tracking-widest uppercase`)로 섹션을 먼저 선언하고 목록을 시작한다.
