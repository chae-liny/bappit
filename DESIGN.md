---
version: alpha
name: 밥핏 (Bappit)
description: Korean recipe personalization mobile web app — clean neutral gray palette, editorial style
colors:
  bg-layer-default: "#FFFFFF"
  bg-neutral-muted: "#F5F5F5"
  bg-neutral-weak: "#EDEDED"
  bg-neutral-solid: "#D9D9D9"
  bg-layer-overlay: "#000000"
  fg-neutral-primary: "#000000"
  fg-neutral-secondary: "#454545"
  fg-neutral-tertiary: "#5D5D5D"
  fg-on-brand-solid: "#FFFFFF"
  stroke-neutral-muted: "#EDEDED"
  stroke-neutral-subtle: "#D9D9D9"
  stroke-focus-ring: "#777777"
  bg-brand-solid: "#202020"
  bg-brand-solid-pressed: "#000000"
  bg-brand-weak: "#FFF8D6"
  stroke-brand-solid: "#202020"
  stroke-brand-weak: "#D6C66D"
  bg-brand-weak-pressed: "#F4E9B6"
  bg-positive-weak: "#EAF5E5"
  fg-positive-contrast: "#506B3D"
  bg-warning-weak: "#FFF8D6"
  fg-warning-contrast: "#827032"
  bg-critical-weak: "#FCE8E5"
  fg-critical-contrast: "#88504B"
  bg-informative-weak: "#E8F3FC"
  fg-informative-contrast: "#3F658C"
  bg-layer-basement: "#F5F5F5"
  bg-layer-floating: "#FFFFFF"
  fg-on-layer-overlay: "#FFFFFF"
  stroke-neutral-weak: "#777777"
typography:
  title-1:
    fontFamily: Pretendard Variable
    fontSize: 24px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.02em
  heading-1:
    fontFamily: Pretendard Variable
    fontSize: 20px
    fontWeight: 700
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
  sm-plus: 10px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  page-x: 20px
  content-max: 393px
  bottom-bar: 72px
components:
  button-brand:
    backgroundColor: "{colors.bg-brand-solid}"
    textColor: "{colors.fg-on-brand-solid}"
    rounded: "{rounded.full}"
    padding: 16px
    typography: "{typography.heading-3}"
  button-brand-hover:
    backgroundColor: "{colors.bg-brand-solid} / 85%"
  button-secondary:
    backgroundColor: "{colors.bg-neutral-muted}"
    textColor: "{colors.fg-neutral-primary}"
    rounded: "{rounded.full}"
  button-ghost:
    textColor: "{colors.fg-neutral-tertiary}"
    rounded: "{rounded.xl}"
  button-destructive:
    backgroundColor: "{colors.bg-critical-weak}"
    textColor: "{colors.fg-critical-contrast}"
    rounded: "{rounded.lg}"
  input:
    backgroundColor: "{colors.bg-layer-default}"
    textColor: "{colors.fg-neutral-primary}"
    rounded: "{rounded.md}"
    padding: 12px
  badge-essential:
    backgroundColor: "{colors.bg-critical-weak}"
    textColor: "{colors.fg-critical-contrast}"
    rounded: "{rounded.full}"
    typography: "{typography.caption-strong}"
  badge-replacement-needed:
    backgroundColor: "{colors.bg-critical-weak}"
    textColor: "{colors.fg-critical-contrast}"
    rounded: "{rounded.full}"
    typography: "{typography.caption-strong}"
  badge-substitute:
    backgroundColor: "{colors.bg-warning-weak}"
    textColor: "{colors.fg-warning-contrast}"
    rounded: "{rounded.full}"
    typography: "{typography.caption-strong}"
  badge-optional:
    backgroundColor: "{colors.bg-positive-weak}"
    textColor: "{colors.fg-positive-contrast}"
    rounded: "{rounded.full}"
    typography: "{typography.caption-strong}"
  badge-uncertain:
    backgroundColor: "{colors.bg-neutral-muted}"
    textColor: "{colors.fg-neutral-primary}"
    rounded: "{rounded.full}"
    typography: "{typography.caption-strong}"
  badge-method-change:
    backgroundColor: "{colors.bg-informative-weak}"
    textColor: "{colors.fg-informative-contrast}"
    rounded: "{rounded.full}"
    typography: "{typography.caption-strong}"
  ingredient-detail-card:
    backgroundColor: "{colors.bg-layer-default}"
    rounded: "{rounded.xl}"
    padding: 20px
---

# 밥핏 Design System

## Overview

밥핏(Bappit)은 레시피 사진을 올리면 AI가 재료를 분석하고 사용자 맞춤 레시피 카드를 만들어주는 모바일 웹앱이다.

UI는 **뉴트럴 그레이 팔레트**를 중심으로 한다. 오렌지나 강렬한 보조색 없이, 뉴트럴 블랙(#202020)과 화이트(#FFFFFF) 사이의 톤 대비만으로 계층을 구성한다. 차분하고 신뢰감 있는 인상을 주면서 콘텐츠(레시피 텍스트, 재료 목록)가 전면에 드러나도록 돕는 스타일이다.

타깃 사용자는 모바일에서 레시피 캡처를 자주 저장해두는 한국 사용자다. 기준 디자인 너비는 393px이다. 모바일은 기기 너비에 맞춰 유동적으로 표시하고, 데스크톱은 393px 너비의 단일 컬럼을 가운데 배치한다.

## Colors

팔레트는 2레이어 토큰 구조(Atomic Palette → Semantic Token)로 구성된다. Yellow (#FFF8D6)를 브랜드 포인트 컬러로 사용하며, Charcoal (#202020)을 주요 CTA에 사용한다.

### Atomic Palette 변경 전후

| 단계 | Amber | Green | Red | Blue |
|---|---|---|---|---|
| 100 | #FFFBEB → #F9F7E9 | #DCFCE7 → #F2F9ED | #FDE8E8 → #FFF2F0 | #DBEAFE → #EEF8FF |
| 200 | #FEF3C7 → #FFF8D6 | #BBF7D0 → #D8EFCB | #FEE2E2 → #FFD9D6 | #BFDBFE → #D6E8FA |
| 300 | #FDE68A → #D3CA9A | #86EFAC → #B9D3A7 | #FECACA → #F1B9B4 | #93C5FD → #AACDF3 |
| 400 | #FCD34D → #BAAF73 | #4ADE80 → #9AB985 | #F87171 → #DC9A94 | #60A5FA → #88B2DF |
| 500 | #FBBF24 → #A19553 | #22C55E → #7EA067 | #EF4444 → #C47E78 | #3B82F6 → #6A98C8 |
| 600 | #D97706 → #877B3B | #16A34A → #66854F | #E42939 → #A76660 | #2563EB → #527EAC |
| 700 | #B45309 → #6D622A | #15803D → #506B3D | #B91C1C → #88504B | #1D4ED8 → #3F658C |
| 800 | #92400E → #534B1E | #166534 → #3D522D | #991B1B → #693C39 | #1E40AF → #2F4D6C |
| 900 | #78350F → #3A3414 | #14532D → #2A3A1E | #7F1D1D → #4B2A27 | #1E3A8A → #20364D |

동일 단계는 OKLCH의 명도와 채도를 맞춘다. 200은 지정된 HEX를 유지하며 Gray는 기존 값을 사용한다. Tailwind 유틸리티는 `bg-palette-amber-200`처럼 `palette-{계열}-{단계}`를 참조한다. Amber와 Red는 `palette-amber-vivid`(#B88A00), `palette-red-vivid`(#FF4242)의 채도 높은 별도 단계가 추가되어 있다.

### Semantic Color 네이밍

`{property}-{role}-{variant}-{state}`를 사용한다. 역할만으로 목적이 명확하면 Variant를 생략하고 기본 상태에는 State를 붙이지 않는다. [SEED의 역할 기반 컬러 가이드](https://seed-design.io/foundations/color/color-role)에서 전경·배경·외곽선과 사용 맥락을 분리하는 방식을 참고했다.

- **Property** — fg · 텍스트와 아이콘 / bg · 배경 / stroke · 외곽선, 구분선, 포커스
- **Role** — layer · 화면 계층과 오버레이 / neutral · 일반 UI / brand · 브랜드 / positive · 긍정 / warning · 주의 / critical · 오류 / informative · 정보
- **Variant** — solid · 강한 채움 또는 외곽선 / weak · 약한 채움 또는 외곽선 / muted · 보조 콘텐츠와 영역 / subtle · 낮은 위계 또는 미세 경계 / contrast · 상태 배경에서 읽기 쉬운 전경
- **State** — pressed · 눌림 / focused · 포커스 / disabled · 비활성. 기본 상태는 생략한다. 현재 포커스 표시는 목적 기반 stroke-focus-ring을 사용하고, 비활성은 컴포넌트 opacity로 표현한다.
- **Layer 및 on-** — basement · 기반 / default · 일반 표면 / floating · 떠 있는 표면. on-은 전경과 그 전경이 놓이는 배경을 연결한다.

Tailwind는 CSS 컬러 이름 앞에 적용 속성 접두사를 붙인다. 예를 들어 `bg-warning-weak`의 배경 유틸리티는 `bg-bg-warning-weak`이다. 기본 배경과 플로팅 배경은 같은 흰색이어도 서로 다른 층으로 유지한다. 브랜드 Yellow(`bg-brand-weak`)와 경고 배경(`bg-warning-weak`)은 모두 `palette-amber-100`을 참조하지만 역할이 다르므로 별도로 유지한다.

### 사용 중인 역할과 참조

#### Layer

화면의 계층을 구분하고 콘텐츠를 담는 영역의 배경에 사용합니다. 페이지, 카드, 패널, 모달, 토스트 등 화면의 공간적 구조에 적용합니다.

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `fg-on-layer-overlay` | Foreground | `palette-gray-00` | `#FFFFFF` | `text-fg-on-layer-overlay` | 이미지 뷰어의 닫기·페이지 이동·로딩 아이콘 |
| `bg-layer-default` | Background | `palette-gray-00` | `#FFFFFF` | `bg-bg-layer-default` | 앱 셸, 기본 헤더, 레시피 카드, 텍스트 입력 화면, 재료 판정 카드 표면 |
| `bg-layer-basement` | Background | `palette-gray-100` | `#F5F5F5` | `bg-bg-layer-basement` | 재료 확인 화면의 선택 재료 요약·카드 그룹 배경 |
| `bg-layer-floating` | Background | `palette-gray-00` | `#FFFFFF` | `bg-bg-layer-floating` | 바텀시트, 다이얼로그, 토스트 |
| `bg-layer-overlay` | Background | `palette-gray-900` | `#000000` | `bg-bg-layer-overlay` | 이미지 뷰어 배경, 다이얼로그 딤드 배경 |

#### Neutral

브랜드나 상태 의미 없이 일반 텍스트, 아이콘, 버튼, 칩, 배지, 입력 필드 및 테두리에 사용합니다. 개별 UI 요소의 정보 위계를 구분하고 시각적으로 강조할 때 사용합니다.

**Foreground · 텍스트 및 아이콘**

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `fg-neutral-primary` | Foreground | `palette-gray-900` | `#000000` | `text-fg-neutral-primary` | 본문, 타이틀, 주요 아이콘 |
| `fg-neutral-secondary` | Foreground | `palette-gray-700` | `#454545` | `text-fg-neutral-secondary` | 보조 설명, 변경 사항 카드의 레이블 및 조리 안내 |
| `fg-neutral-tertiary` | Foreground | `palette-gray-600` | `#5D5D5D` | `text-fg-neutral-tertiary` | 재료 수량, 레시피 메타데이터, 플레이스홀더, 글자 수 카운터 |
| `fg-neutral-disabled` | Foreground | `palette-gray-400` | `#ABABAB` | `text-fg-neutral-disabled` | 비활성 버튼의 텍스트 및 아이콘 |

**Background · 배경**

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-neutral-muted` | Background | `palette-gray-100` | `#F5F5F5` | `bg-bg-neutral-muted` | 조리 순서 숫자, 판단 불가 배지, 보조 정보 요소 |
| `bg-neutral-weak` | Background | `palette-gray-200` | `#EDEDED` | `bg-bg-neutral-weak` | 재료 칩, 선택 행, 레시피 탭 및 입력 배경 |
| `bg-neutral-solid` | Background | `palette-gray-300` | `#D9D9D9` | `bg-bg-neutral-solid` | 데스크톱 폰 컨테이너 외부 프레임 |

**Stroke · 테두리 및 구분선**

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `stroke-neutral-muted` | Stroke | `palette-gray-200` | `#EDEDED` | `border-stroke-neutral-muted` | 재료 칩 미선택 테두리, 레시피 카드 섹션, 변경 사항 카드, 하단 CTA 영역 구분 |
| `stroke-neutral-subtle` | Stroke | `palette-gray-300` | `#D9D9D9` | `border-stroke-neutral-subtle` | 아웃라인 버튼 외곽선 |
| `stroke-neutral-weak` | Stroke | `palette-gray-500` | `#777777` | `border-stroke-neutral-weak` | 텍스트 입력 식별 외곽선 |

**Interaction · 상호작용 상태**

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `stroke-focus-ring` | Stroke | `palette-gray-500` | `#777777` | `border-stroke-focus-ring` | Button, 입력 요소, 재료 칩 및 대체재 선택의 키보드 포커스 |

#### Brand

브랜드 아이덴티티를 표현하거나 주요 행동과 선택 상태를 강조할 때 사용합니다. Charcoal은 핵심 행동, Yellow는 브랜드 경험 및 선택 상태에 사용합니다.

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `fg-on-brand-solid` | Foreground | `palette-gray-00` | `#FFFFFF` | `text-fg-on-brand-solid` | 브랜드 CTA·로딩 아이콘, 홈 업로드 아이콘 |
| `bg-brand-solid` | Background | `palette-gray-800` | `#202020` | `bg-bg-brand-solid` | 브랜드 CTA |
| `bg-brand-solid-pressed` | Background | `palette-gray-900` | `#000000` | `bg-bg-brand-solid-pressed` | 브랜드 CTA 누름 |
| `bg-brand-weak` | Background | `palette-amber-100` | `#FFF8D6` | `bg-bg-brand-weak` | 레시피 결과 화면 배경(헤더·본문·하단 CTA), 재료 칩 선택 상태 배경 |
| `bg-brand-weak-pressed` | Background | `palette-amber-200` | `#F4E9B6` | `bg-bg-brand-weak-pressed` | 재료 칩 선택 상태 눌림 |
| `stroke-brand-solid` | Stroke | `palette-gray-800` | `#202020` | `border-stroke-brand-solid` | 선택 컨트롤 및 Textarea 포커스 테두리 |
| `stroke-brand-weak` | Stroke | `palette-amber-400` | `#D6C66D` | `border-stroke-brand-weak` | 재료 칩 선택 상태의 브랜드 포인트 테두리 |

#### Positive

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-positive-weak` | Background | `palette-green-100` | `#EAF5E5` | `bg-bg-positive-weak` | 없어도 무방 배경 |
| `fg-positive-contrast` | Foreground | `palette-green-700` | `#506B3D` | `text-fg-positive-contrast` | 없어도 무방 텍스트 |

#### Warning

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-warning-weak` | Background | `palette-amber-100` | `#FFF8D6` | `bg-bg-warning-weak` | 대체 가능 배경 |
| `fg-warning-contrast` | Foreground | `palette-amber-700` | `#827032` | `text-fg-warning-contrast` | 대체 가능 텍스트 |

#### Critical

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-critical-weak` | Background | `palette-red-100` | `#FCE8E5` | `bg-bg-critical-weak` | 필수 재료 배지와 이미지 저장 오류 안내 배경 |
| `fg-critical-contrast` | Foreground | `palette-red-700` | `#88504B` | `text-fg-critical-contrast` | 필수 재료 텍스트, 이미지 저장 오류 문구 및 실패 토스트 아이콘 |

#### Informative

| Semantic Token | Property | Primitive | HEX | Tailwind | 서비스 사용처 |
|---|---|---|---|---|---|
| `bg-informative-weak` | Background | `palette-blue-100` | `#E8F3FC` | `bg-bg-informative-weak` | 조리법 변경 배경 |
| `fg-informative-contrast` | Foreground | `palette-blue-700` | `#3F658C` | `text-fg-informative-contrast` | 조리법 변경 텍스트 |

### 마이그레이션 및 정리

이전 개편에서 37개를 33개로 정리했다. 아래 표는 이름 변경, 분리, 삭제를 기록한다. 표에 없는 기존 토큰은 유지했다.

| 이전 | 이후 |
|---|---|
| `bg-layer-solid` | `bg-layer-default` / 플로팅 표면은 `bg-layer-floating` |
| `bg-layer-muted` | `bg-neutral-muted` / 화면 기반은 `bg-layer-basement` |
| `bg-layer-solid-muted` | `bg-neutral-weak` |
| `bg-layer-inverted` | `bg-layer-overlay` |
| `fg-neutral-solid` | `fg-neutral-primary` |
| `fg-neutral-weak` | `fg-neutral-tertiary` |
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

현재 Semantic Token은 총 32개다. 앱과 Storybook은 각 Role 안에서 Foreground → Background → Stroke → Interaction 순으로 사용 중인 그룹만 표시한다.

| 통합한 토큰 | 유지한 토큰 | 이유 |
|---|---|---|
| `bg-neutral-subtle` | `bg-neutral-muted` | 판단 불가 배경에 기존 Gray 100을 사용한다. 배경은 `#F3F4F6`에서 `#F5F5F5`로 조정되며 중복 Primitive를 제거한다. |
| `fg-positive` | `fg-positive-muted` | 요약 카드의 레이블과 조리 안내를 같은 보조 텍스트 색으로 맞춘다. 레이블 굵기와 크기로 위계를 유지한다. |

변경 사항 카드는 결과를 설명하는 보조 영역이다. 레이블과 조리 안내는 `fg-positive-muted`에서 `fg-neutral-secondary`(Gray 700, #454545)로, 내부 구분선은 `stroke-positive-muted`에서 `stroke-neutral-muted`(Gray 200, #EDEDED)로 통합했다. 긍정 판정 배지는 `fg-positive-contrast`를 사용한다.

`palette-recipe-summary-detail`과 `palette-recipe-summary-divider`를 제거했다. Primitive는 Gray·Amber·Green·Red·Blue의 계열과 밝기 단계로만 정의하며, 기존 46개 단계형 HEX를 유지한다.

기존 붉은 오류색 `#E42939`는 흰색 위에서 4.49:1로 일반 텍스트 기준 4.5:1 미만이다. 오류 문구와 토스트 아이콘, 필수 배지는 `fg-critical-contrast`(Red 700)를 사용한다. 입력·아웃라인 외곽선과 포커스는 Gray 500(`stroke-neutral-weak`, `stroke-focus-ring`)을 쓴다. 보조 텍스트는 Gray 600(`fg-neutral-tertiary`, #5D5D5D)으로 변경하여 WCAG AA(4.5:1) 대비를 충족한다. 카드 외곽선과 섹션 구분선은 기존 옅은 색을 유지한다.

## Typography

단일 서체 **Pretendard Variable**을 사용한다. 가변 폰트이므로 중간 웨이트(500, 600)를 자유롭게 활용할 수 있다.

| 이름 | CSS 유틸리티 | weight/size | 용도 |
|---|---|---|---|
| Brand | (유틸리티 없음) `text-xl font-black` | 900 / 20px | 앱 이름 "밥핏" 전용. 한 화면에 한 번만. |
| Title 1 | `type-title-1` | 700 / 24px (line-height 36px) | 페이지 주제 타이틀, 메인 슬로건 |
| Heading 1 | `type-heading-1` | 700 / 20px | 섹션 제목, 레시피 카드 타이틀 |
| Heading 2 | `type-heading-2` | 600 / 18px | 카드 서브타이틀, 모달 제목, 중간 계층 헤딩 |
| Heading 3 | `type-heading-3` | 600 / 16px | 서브 섹션, 재료 그룹명 |
| Body 1 | `type-body-1` | 400 / 16px | 긴 설명, 안내 문구 |
| Body 2 | `type-body-2` | 400 / 14px | 재료 항목, 조리 단계 본문 |
| Label | `type-label` | 600 / 14px | 버튼 텍스트, 인라인 레이블 |
| Caption | `type-caption` | 400 / 12px | 출처, 메타 정보, 보조 설명 |
| Caption Strong | `type-caption-strong` | 600 / 12px | 강조 캡션, 파일 형식 안내 |
| Recipe Ingredient | `type-recipe-ingredient` | 600 / 14px (line-height 21px) | 레시피 카드 재료명 |
| Recipe Body | `type-recipe-body` | 400 / 14px (line-height 21px) | 레시피 카드 조리 방법 본문, 재료 수량 |
| Label Caps | (유틸리티 없음) `text-xs font-bold tracking-widest uppercase` | 700 / 12px | 섹션 레이블("재료", "조리 순서") |

한글 fallback 순서: Pretendard Variable → -apple-system → Apple SD Gothic Neo → Noto Sans KR → Malgun Gothic → sans-serif.

## Layout

모바일과 데스크톱 모두 단일 컬럼을 사용한다.

- 기준 디자인 너비: **393px**. `max-w-content-max` 토큰은 393px이며, 루트 콘텐츠와 하단 고정 CTA, 오버레이에 `sm:` breakpoint부터 공통 적용한다.
- 모바일: 최소 검증 너비 **360px**. 393px 미만과 초과 모두 실제 viewport 너비를 사용하며, 데스크톱에서는 콘텐츠를 최대 393px로 가운데 정렬한다.
- 페이지 좌우 패딩: `page-x` **20px**. 각 화면의 기존 개별 여백은 유지한다.
- 터치 영역: 단독 아이콘·텍스트 버튼(뒤로, 초기화, 샘플 체험, 의견 남기기)은 보이는 크기를 유지하고 음수 마진과 패딩으로 터치 영역을 44px 이상 확보한다. 칩과 `md` 버튼은 40px이며 8px 간격으로 배치한다.
- 높이: `min-h-dvh`를 사용해 모바일 주소창 변화에 대응한다. safe area 상하 inset은 기존 패딩에 더한다.
- 하단 고정 CTA: 콘텐츠 컬럼과 같은 폭과 중심선을 사용한다. 스크롤 콘텐츠에는 CTA 높이만큼 하단 여유를 둔다.
- 기본 Tailwind 반응형 breakpoint: `sm` 640px, `md` 768px, `lg` 1024px. 콘텐츠 최대 너비는 breakpoint와 무관하게 393px이다.

## Icons

아이콘 라이브러리로 **Lucide React**(`lucide-react`)만 사용한다.

- 크기: 3단계 — S `w-4 h-4`(16px) · M `w-5 h-5`(20px) · L `w-6 h-6`(24px)
  - **S (16px):** 인라인 아이콘, 보조 액션, 버튼 내부 기본
  - **M (20px):** 강조 액션, 네비게이션, SelectionButtonGroup
  - **L (24px):** 업로드 등 주요 CTA 내부, 로딩 스피너(전체화면)
- 색상: `text-fg-neutral-primary`(강조) / `text-fg-neutral-secondary`(보조) / `text-fg-neutral-tertiary`(낮은 중요도 보조 아이콘) / `text-fg-neutral-primary`(shadcn 연동), 맥락에 따라 시맨틱 컬러 사용
- 굵기: 기본 `stroke-width="2"` 유지 (Lucide 기본값)
- 다른 아이콘 라이브러리 혼용 금지

## Shadow Foundation

### Shadow Tokens

기반 색상: `palette-gray-900` (#000000) · 각 토큰의 Opacity로 강도 조절 · 임의 hex 하드코딩 금지

| Token | CSS Variable | X | Y | Blur | Spread | Opacity | 사용 목적 |
|---|---|---|---|---|---|---|---|
| shadow-bottom | `--shadow-bottom` | 0 | -4px | 16px | 0 | 8% | 하단 고정 CTA 영역 |
| shadow-floating | `--shadow-floating` | 0 | 4px | 16px | 0 | 12% | 토스트 및 플로팅 요소 |
| shadow-overlay | `--shadow-overlay` | 0 | 8px | 32px | 0 | 16% | 모달 및 다이얼로그 |

### 사용 기준

- **shadow-bottom:** 하단 고정 CTA 컨테이너(`fixed bottom-0 …`) — 본문과 하단 영역을 자연스럽게 구분
- **shadow-floating:** `<Toaster>` 및 플로팅 요소
- **shadow-overlay:** `<DialogContent>` (모달 및 다이얼로그)
- 일반 카드, 버튼, 칩, 상단 헤더에는 적용하지 않는다
- 개별 버튼이 아닌 하단 영역 **전체 컨테이너**에 적용
- 재료 확인, 레시피 카드, 텍스트 입력의 하단 고정 CTA 컨테이너에는 상단 Stroke 대신 `shadow-bottom`을 사용한다. 버튼 자체의 테두리는 버튼 Variant를 따른다.

### Elevation 계층 표현 방식

1. **배경색 대비:** Background(#FFFFFF) ↔ Muted(#F5F5F5) ↔ Border(#EDEDED)
2. **테두리:** `border border-stroke-neutral-muted` 1px 솔리드 (섹션). 입력·아웃라인 컨트롤은 `stroke-neutral-weak`
3. **Shadow:** 위 토큰 3종 — 계층적 고정 요소에만 사용

## Shapes

9가지 공통 Radius 토큰으로 모든 모서리 처리를 관리한다. 임의의 수치를 하드코딩하지 않고 반드시 토큰을 참조한다.

| 토큰 | 값 | 사용 컴포넌트 |
|---|---:|---|
| radius-none | 0px | 모서리 처리가 필요 없는 영역 |
| radius-xs | 4px | 체크박스, 작은 인디케이터 |
| radius-sm | 8px | 배지, 태그 |
| radius-sm-plus | 10px | 작은 버튼(sm/xs) |
| radius-md | 12px | 입력창, 옵션 선택 버튼, 썸네일 |
| radius-lg | 16px | 카드 |
| radius-xl | 24px | 모달, 바텀시트, 결과 레시피 카드 |
| radius-2xl | 32px | 데스크톱 폰 컨테이너 프레임 |
| radius-full | 9999px | 행동 버튼(Primary·Secondary·하단 CTA), 칩, 배지, 원형 아이콘 버튼, 토글 |

**원칙:**
- 컴포넌트의 크기와 역할이 같으면 Radius도 같다. 중요도에 따라 다르게 적용하지 않는다.
- 중첩된 컨테이너는 외부보다 내부 Radius를 작게 설정한다 (예: 카드 radius-xl → 내부 메모 박스 radius-lg).
- radius-full은 원형 또는 알약형 컴포넌트에만 사용한다.
- 상태 변화(hover, active, focus, disabled)에 따라 Radius가 달라지지 않는다.

## Components

### Button

주요 Button variant는 Brand, Secondary, Ghost다. 크기는 `lg` 56px(주요 CTA, 좌우 24px, 아이콘 간격 8px) · `md` 40px · `sm` 32px · `xs` 28px이다.

**Brand:** Primary 배경, Primary-foreground 텍스트, `rounded-full` 형태. 한 화면의 가장 중요한 단일 액션에만 사용. 하단 고정 CTA 영역의 메인 버튼이 여기 해당한다.

**Secondary:** `bg-neutral-muted` 배경과 `fg-neutral-primary` 텍스트를 사용한다. Primary CTA와 함께 배치하는 보조 액션에 사용한다.

**Ghost:** 배경을 채우지 않는 낮은 강조도의 액션에 사용한다.

**Radius 규칙:** `default`·`brand`·`secondary`·`outline` variant는 모든 size에서 `rounded-full`이며 `buttonVariants`의 `compoundVariants`로 지정한다(size 클래스보다 우선). Ghost·destructive·white·link는 size별 Radius를 유지한다. '있어요/없어요'와 피드백 평가 버튼 같은 옵션 선택 버튼은 Button을 쓰더라도 `rounded-md`(12px)를 직접 지정한다. 상태(hover, pressed, focus, disabled, loading)에 따라 Radius는 바뀌지 않는다.

### Spinner 및 Loading

- 공통 컴포넌트: `components/ui/spinner.tsx` (shadcn/ui 공식 Spinner).
- Lucide `LoaderCircle`, `animate-spin`, 기본 `size-4`(16px). `currentColor`로 부모 Foreground를 상속한다.
- CTA: 공통 `Button`의 `loading` / `loadingText` 사용. Spinner 20px + 텍스트, `gap-2`(8px), 그룹 중앙 정렬, `fg-inverse`, 기존 블랙 배경 유지.
- 로딩 버튼은 disabled로 중복 클릭을 막고 `disabled:opacity-100`으로 흐려지지 않게 한다. 기존 너비·높이·위치는 유지한다. 일반 disabled는 기존 opacity를 유지한다.
- 문구: 맞춤 정리 `정리 중…`, 이미지 저장 `이미지 저장 중…`. 실제 작업 상태에 연결하고 완료·실패 시 해제한다.
- Toast: `components/ui/sonner.tsx` 공통 Toaster의 loading 아이콘에 20px Spinner와 `text-fg-neutral-primary`를 적용한다. 기존 문구·간격·배경·패딩·반경·shadow·위치를 유지한다.
- 서비스·디자인 시스템·Storybook에서 동일한 Spinner, Button, Toaster를 참조한다.

### Badge

재료 판정 태그는 `components/ui/badge.tsx`의 판정 variant 6종을 사용한다. 서비스(재료 확인 화면), Storybook(`UI/Badge`), 디자인 시스템 페이지가 같은 문구와 variant를 참조한다.

| 재료 판정 (표시 문구) | variant | 배경 | 텍스트 | 대비(WCAG) |
|---|---|---|---|---|
| 필수 재료 | `essential` | `bg-critical-weak` | `fg-critical-contrast` | 5.40:1 |
| 대체재 필요 | `replacement_needed` | `bg-critical-weak` | `fg-critical-contrast` | 5.40:1 |
| 대체 가능 | `substitute` | `bg-warning-weak` | `fg-warning-contrast` | 4.56:1 |
| 없어도 무방 | `optional` | `bg-positive-weak` | `fg-positive-contrast` | 5.32:1 |
| 조리법 변경 | `method_change` | `bg-informative-weak` | `fg-informative-contrast` | 5.41:1 |
| 판단 불가 | `uncertain` | `bg-neutral-muted` | `fg-neutral-primary` | 19.26:1 |

- 공통 스타일: `type-caption-strong`(12px/600), 높이 `h-5`(20px), 좌우 `px-2`(8px), 상하 `py-0.5`(2px), 아이콘 간격 `gap-1`(4px).
- Radius: 판정 variant 6종은 `rounded-full`을 variant 안에 포함한다. 호출부에서 `rounded-full`을 따로 지정하지 않는다. 판정이 아닌 `default`, `secondary`, `outline`, `ghost`, `destructive`, `link`는 기본 `rounded-sm`(8px)을 유지한다.
- 대비는 `globals.css`의 Primitive HEX로 계산했다(WCAG 2.x 상대 휘도). 일반 텍스트 AA 기준 4.5:1을 모두 넘으며, `대체 가능`이 가장 낮다.

### Chip

토글 가능한 칩 컴포넌트. `components/ui/chip.tsx`의 `Chip` 컴포넌트를 사용한다.

**사이즈 베리언트:**

| 사이즈 | 용도 | 높이 | 패딩 | 텍스트 |
|---|---|---|---|---|
| `lg` (기본) | 재료 선택 화면 | `h-10` (40px) | `px-3.5` | `type-label` (14px/600) |
| `md` | 피드백 바텀시트 칩 | `h-8` (32px) | `px-2.5` | `type-caption-strong` (12px/600) |

**공통 원칙:**
- 선택(Selected) / 미선택(Default) 양쪽에 `border`(1px)를 항상 적용한다. 테두리 색만 전환하여 레이아웃 시프트를 방지한다.
- 상태별 변경 항목: 배경색·테두리 색·수량 텍스트 컬러만 전환한다. padding, font-size, font-weight, line-height, border-width, 크기 관련 transform은 불변.
- **Default:** `bg-bg-layer-default border border-stroke-neutral-subtle text-fg-neutral-primary hover:bg-bg-neutral-muted active:bg-bg-neutral-weak` — 흰색 배경, 회색 테두리
- **Selected:** `bg-bg-layer-default border border-stroke-brand-solid shadow-[inset_0_0_0_1px_var(--stroke-brand-solid)] text-fg-neutral-primary active:bg-bg-neutral-muted` — 어두운 2px 테두리(1px border + 1px inset). 테두리 두께는 그대로라 크기·글자 위치가 변하지 않는다.
- 재료 확인 화면의 칩은 "없는 재료"를 고르는 컨트롤이므로 노란 배경이나 체크 아이콘을 쓰지 않는다. `strikeOnSelect`를 켜면 선택 시 재료명과 수량(사이 공백 포함)에 `line-through`(1px)를 적용하고 글자색을 `fg-neutral-secondary`(#454545, 흰 배경 대비 9.7:1 이상)로 바꾼다. 굵기·크기·패딩은 그대로다. 이 옵션은 재료 확인 화면에서만 켜고 피드백 칩 등에는 쓰지 않는다.
- **수량 텍스트:** `lg` → `type-body-2` (14px/400), `md` → `type-caption` (12px/400). Default → `text-fg-neutral-tertiary`, Selected → `text-fg-neutral-secondary`

선택한 재료 상세 영역은 `bg-layer-basement`, 각 재료 판정 카드는 `bg-layer-default` 표면에 표시한다. 하단 고정 CTA 컨테이너도 `bg-layer-default`를 사용한다.

### SelectionButtonGroup

대체 재료 카드(VerdictCard) 하단에서 "있어요 / 없어요" 보유 여부를 묻는 라디오 그룹 버튼이다. `components/ui/selection-button-group.tsx`의 `<SelectionButtonGroup>` 컴포넌트를 사용한다.

- **레이아웃:** `flex gap-2`, 각 버튼 `flex-1` (1:1 비율 균등 분할)
- **높이:** Button `md` 사이즈 `h-10` (40px)
- **반경:** `rounded-md` (12px)
- **아이콘 크기:** `w-5 h-5` (20px), `strokeWidth={2}`, 선택 여부와 무관하게 항상 표시
- **아이콘 색상:** 모노크롬 — 상태별 텍스트 컬러를 그대로 따름 (green/red 없음)
- **타이포그래피:** `type-label`

**상태별 색상 (Stroke 방식):**

| 상태 | 배경 | 테두리 | 텍스트·아이콘 |
|---|---|---|---|
| Default (미선택) | `bg-bg-neutral-muted` | `border-2 border-transparent` | `text-fg-neutral-secondary` (#454545) |
| Selected (선택됨) | `bg-bg-neutral-muted` | `border-2 border-stroke-brand-solid` (#202020) | `text-fg-neutral-primary` (#000000) |
| Pressed (누르는 순간) | `active:bg-bg-neutral-muted/70` | 선택 상태에 따라 유지 | 선택 상태에 따라 유지 |

**레이아웃 시프트 방지:** Default / Selected 양쪽에 `border-2`를 항상 적용한다. 미선택에는 `border-transparent`로 테두리를 숨기고, 선택 시 `border-stroke-brand-solid`로 전환한다.

**인터랙션 규칙:**
- 라디오 그룹 시맨틱(`role="radiogroup"` / `role="radio"` / `aria-checked`)
- 같은 버튼을 다시 누르면 선택 해제 → `null` 반환 (토글 디셀렉트)
- 다른 버튼을 선택하면 기존 선택 자동 해제

**컨텍스트 연동 — 취소선:**
- VerdictCard 헤더의 기존 재료 `type-heading-3` 텍스트와 수량은, `substitute_have` / `substitute_omitted` / `optional` / `optional_fallback` / `method_change` / `method_change_fallback` 상태에서 `line-through text-fg-neutral-tertiary`로 처리된다. `substitute_required`에서는 원래 재료를 취소선 없이 표시한다.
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

### Floating Bottom Sheet (온보딩 · 의견 남기기)

`DialogContent`의 `variant="floating"`. 온보딩 시트(`components/OnboardingSheet.tsx`, 현재 홈에서는 띄우지 않음)와 의견 남기기 시트(`components/FeedbackSheet.tsx`)에 사용하며, 다른 시트·모달은 기본 variant를 유지한다. 공용 동작(위치 측정, 스와이프 닫기)은 `lib/floating-sheet.ts`에 있다. 온스크린 키보드가 올라오면 보이는 영역 하단 기준으로 올라간다. 모바일과 데스크톱이 같은 형태이고 중앙 모달로 바뀌지 않는다.

| 항목 | 값 |
|---|---|
| 배경·Radius | `bg-layer-floating` · `rounded-2xl`(32px), 네 모서리 동일 |
| Border · Shadow | 없음 |
| 위치·폭 | 서비스 컨테이너(`[data-phone-container]`)를 측정해 좌·우·하단 경계에서 각각 12px. 모바일은 컨테이너가 뷰포트 전체이므로 뷰포트 기준, 데스크톱은 가운데 떠 있는 흰색 컨테이너 기준. 컨테이너가 뷰포트보다 길면 화면에 보이는 부분의 하단을 기준으로 한다 |
| 하단 외부 여백 | 컨테이너 하단 + `max(12px, env(safe-area-inset-bottom, 0px))`. 내부 하단 패딩 20px과 중복 적용하지 않는다 |
| 최대 높이 | `min(90dvh, 보이는 컨테이너 높이 − 24px)`. 작은 화면에서는 내용 영역(`data-scroll-area`)만 스크롤, CTA는 항상 표시 |
| 내부 패딩 | 상단 24px · 좌우 20px · 하단 20px |
| 간격 | 상단→문구 24 · 문구→Visual 24 · Visual→CTA 24 · CTA→하단 20 |
| Dim | `bg-layer-overlay` 40%, Blur 없음, 브라우저 전체 |
| 타이포 | 제목과 본문을 나누지 않은 한 문장, `type-heading-2`(18px/600/26px, `fg-neutral-primary`), 왼쪽 정렬·`break-keep`. 보조 설명 없음 |
| CTA | 공통 Button `brand` `lg`(56px, Full Radius) · 전체 폭 |
| 닫기 버튼 | 없음. 닫기는 시작하기·Dim 클릭·스와이프·ESC로만 한다 |
| 모션 | 아래에서 올라옴/내려감 250ms + Dim 페이드. `prefers-reduced-motion`에서는 애니메이션 없음 |

시트는 Portal로 body에 렌더링되어 Dim이 브라우저 전체를 덮는다. 대신 위치는 CSS만으로 컨테이너 크기를 알 수 없으므로 `OnboardingSheet`가 열릴 때 컨테이너의 실제 위치를 측정해 `--sheet-left`, `--sheet-w`, `--sheet-bottom`, `--sheet-maxh`를 설정하고, 창 크기 변경과 컨테이너 크기 변경에 맞춰 다시 계산한다. `app/globals.css`의 `--sheet-*`와 `--content-w`(layout 폰 컨테이너와 같은 공식)는 측정 전 폴백이다. 고정 `bottom` 값이나 너비는 쓰지 않는다. 제목은 `DialogTitle` 기본 `type-heading-3`보다 우선하도록 `type-heading-2!`로 지정한다(`type-*` 유틸리티는 `cn`이 충돌로 인식하지 못한다).

종료는 시작하기, Dim 클릭, 아래로 스와이프(터치·마우스 드래그), ESC 모두 가능하다. 스와이프는 내용 영역이 맨 위일 때만 시트를 움직여 내부 스크롤과 충돌하지 않는다. 노출 여부는 `localStorage`의 `bappit_onboarding_seen_v1`에 `"1"`로 저장하며, 저장소 접근이 막힌 환경에서는 같은 페이지 로드 안에서만 다시 뜨지 않도록 메모리 플래그를 쓴다.

### Input

`stroke-neutral-weak` 1px, `rounded-md`(12px), `h-9` 기본 높이, `px-3 py-1` 패딩. Focus 상태에서 ring(`--stroke-focus-ring` 토큰) 3px 표시. Textarea도 동일 스타일(`rounded-md`, `px-3 py-3`, auto-height). **타이포그래피:** 본문·플레이스홀더 모두 `type-body-2` (14px/400) 적용.

**Textarea 글자 수 표시:** `showCount` prop으로 활성화. `maxLength` prop이 있으면 `현재/최대` 형식, 없으면 `현재` 숫자만 표시. 위치는 Textarea 외부 하단 우측, `type-caption text-fg-neutral-tertiary`. 최대 글자 수 도달 시 `text-fg-warning-contrast`로 전환.

| Prop | 타입 | 설명 |
|---|---|---|
| `showCount` | `boolean` | 글자 수 표시 여부 |
| `maxLength` | `number` | 최대 글자 수 (HTML maxlength 연동) |

### Recipe Card

PNG 내보내기 대상이 되는 카드는 Tailwind 클래스 대신 인라인 `style`로 색상을 지정한다(html2canvas 렌더링 호환). 배경 `#F5F5F5`, 구분선 `#E9E9E9`, 섹션 레이블/번호 `#3D3D3D`.

## Do's and Don'ts

- **Do** Brand 버튼(`variant="brand"`)은 한 화면에 하나만 배치한다. 같은 화면에 두 개의 primary 액션이 필요하면 하나를 Secondary(`variant="secondary"`)로 낮춘다.
- **Don't** Verdict 판정 뱃지(amber·red·green)를 primary/muted 계열로 교체하지 않는다. 색이 의미를 전달하는 유일한 시맨틱 컬러다.
- **Do** 모든 텍스트–배경 조합에서 WCAG AA 대비율(일반 텍스트 4.5:1, 큰 텍스트 3:1)을 준수한다. `fg-neutral-primary`(#000000)와 `bg-layer-default`(#FFFFFF)의 대비는 21:1이다.
- **Don't** 하단 고정 CTA 바 외부에 Brand 버튼을 중복 배치하지 않는다. 스크롤 중인 본문 안에 같은 액션의 버튼을 한 번 더 넣지 않는다.
- **Do** 재료 목록, 조리 단계처럼 반복 아이템이 많은 뷰에서는 Label Caps(`text-xs font-bold tracking-widest uppercase`)로 섹션을 먼저 선언하고 목록을 시작한다.
