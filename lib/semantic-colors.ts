export const colorNaming = [
  ["Property", "fg · 텍스트와 아이콘 / bg · 배경 / stroke · 외곽선, 구분선, 포커스"],
  ["Role", "layer · 화면 계층과 오버레이 / neutral · 일반 UI / brand · 브랜드 / positive · 긍정 / warning · 주의 / critical · 오류 / informative · 정보"],
  ["Variant", "solid · 강한 채움 또는 외곽선 / weak · 약한 채움 또는 외곽선 / muted · 보조 콘텐츠와 영역 / subtle · 낮은 위계 또는 미세 경계 / contrast · 상태 배경에서 읽기 쉬운 전경"],
  ["State", "pressed · 눌림 / focused · 포커스 / disabled · 비활성. 기본 상태는 생략한다. 현재 포커스 표시는 목적 기반 stroke-focus-ring을 사용하고, 비활성은 컴포넌트 opacity로 표현한다."],
  ["Layer 및 on-", "basement · 기반 / default · 일반 표면 / floating · 떠 있는 표면. on-은 전경과 그 전경이 놓이는 배경을 연결한다."],
];

export const semanticColorRoles = [
  { role: "Layer", tokens: [
    {"name": "bg-layer-default", "property": "Background", "ref": "palette-gray-00", "hex": "#FFFFFF", "utility": "bg-bg-layer-default", "usage": "앱 셸, 재료 카드, 레시피 카드 화면·헤더·하단 CTA, 텍스트 입력 화면, 재료 칩 미선택 배경"},
    {"name": "bg-layer-overlay", "property": "Background", "ref": "palette-gray-900", "hex": "#000000", "utility": "bg-bg-layer-overlay", "usage": "이미지 미리보기 및 다이얼로그 스크림"},
    {"name": "bg-layer-basement", "property": "Background", "ref": "palette-gray-100", "hex": "#F5F5F5", "utility": "bg-bg-layer-basement", "usage": "재료 확인 화면의 선택 재료·판정 카드 그룹 배경"},
    {"name": "bg-layer-floating", "property": "Background", "ref": "palette-gray-00", "hex": "#FFFFFF", "utility": "bg-bg-layer-floating", "usage": "재료 선택 다이얼로그·서비스 토스트 표면"},
    {"name": "fg-on-layer-overlay", "property": "Foreground", "ref": "palette-gray-00", "hex": "#FFFFFF", "utility": "text-fg-on-layer-overlay", "usage": "이미지 뷰어의 닫기·페이지 이동·로딩 아이콘"},
  ] },
  { role: "Neutral", tokens: [
    {"name": "bg-neutral-muted", "property": "Background", "ref": "palette-gray-100", "hex": "#F5F5F5", "utility": "bg-bg-neutral-muted", "usage": "홈 예시·안내, 재료 칩 미선택 호버, 재료 카드, 대체재 선택, 조리 순번, 판단 불가 배지"},
    {"name": "bg-neutral-weak", "property": "Background", "ref": "palette-gray-200", "hex": "#EDEDED", "utility": "bg-bg-neutral-weak", "usage": "재료 칩, 선택 행, 레시피 탭 및 입력 배경"},
    {"name": "bg-neutral-solid", "property": "Background", "ref": "palette-gray-300", "hex": "#D9D9D9", "utility": "bg-bg-neutral-solid", "usage": "레시피 하단의 재료 선택 바꾸기, 다른 레시피 올리기, 기존 레시피대로 정리하기 버튼"},
    {"name": "fg-neutral-primary", "property": "Foreground", "ref": "palette-gray-900", "hex": "#000000", "utility": "text-fg-neutral-primary", "usage": "본문, 타이틀, 주요 아이콘"},
    {"name": "fg-neutral-secondary", "property": "Foreground", "ref": "palette-gray-700", "hex": "#454545", "utility": "text-fg-neutral-secondary", "usage": "보조 설명, 레시피 변경 사항 카드의 레이블 및 조리 안내"},
    {"name": "fg-neutral-tertiary", "property": "Foreground", "ref": "palette-gray-500", "hex": "#777777", "utility": "text-fg-neutral-tertiary", "usage": "흰색·Gray 100 표면의 재료 수량, 레시피 메타데이터, 안내"},
    {"name": "fg-neutral-disabled", "property": "Foreground", "ref": "palette-gray-400", "hex": "#ABABAB", "utility": "text-fg-neutral-disabled", "usage": "플레이스홀더 텍스트, 비활성 아이콘"},
    {"name": "stroke-neutral-muted", "property": "Stroke", "ref": "palette-gray-200", "hex": "#EDEDED", "utility": "border-stroke-neutral-muted", "usage": "재료 칩 미선택 테두리, 레시피 카드 섹션, 변경 사항 카드, 하단 CTA 영역 구분"},
    {"name": "stroke-focus-ring", "property": "Stroke", "ref": "palette-gray-500", "hex": "#777777", "utility": "border-stroke-focus-ring", "usage": "Button, 입력 요소, 재료 칩 및 대체재 선택의 키보드 포커스"},
    {"name": "stroke-neutral-weak", "property": "Stroke", "ref": "palette-gray-500", "hex": "#777777", "utility": "border-stroke-neutral-weak", "usage": "텍스트 입력과 아웃라인 버튼 식별 외곽선"},
  ] },
  { role: "Brand", tokens: [
    {"name": "fg-on-brand-solid", "property": "Foreground", "ref": "palette-gray-00", "hex": "#FFFFFF", "utility": "text-fg-on-brand-solid", "usage": "브랜드 CTA·로딩 아이콘, 홈 업로드 아이콘"},
    {"name": "bg-brand-solid", "property": "Background", "ref": "palette-gray-800", "hex": "#202020", "utility": "bg-bg-brand-solid", "usage": "브랜드 CTA"},
    {"name": "bg-brand-solid-pressed", "property": "Background", "ref": "palette-gray-900", "hex": "#000000", "utility": "bg-bg-brand-solid-pressed", "usage": "브랜드 CTA 누름"},
    {"name": "bg-brand-weak", "property": "Background", "ref": "palette-amber-100", "hex": "#FFF8D6", "utility": "bg-bg-brand-weak", "usage": "Butter 브랜드 포인트, 재료 칩 선택 상태 배경"},
    {"name": "bg-brand-weak-pressed", "property": "Background", "ref": "palette-amber-200", "hex": "#F4E9B6", "utility": "bg-bg-brand-weak-pressed", "usage": "재료 칩 선택 상태 눌림"},
    {"name": "stroke-brand-solid", "property": "Stroke", "ref": "palette-gray-800", "hex": "#202020", "utility": "border-stroke-brand-solid", "usage": "선택 컨트롤 및 Textarea 포커스 테두리"},
    {"name": "stroke-brand-weak", "property": "Stroke", "ref": "palette-amber-400", "hex": "#D6C66D", "utility": "border-stroke-brand-weak", "usage": "재료 칩 선택 상태의 브랜드 포인트 테두리"},
  ] },
  { role: "Positive", tokens: [
    {"name": "bg-positive-weak", "property": "Background", "ref": "palette-green-100", "hex": "#EAF5E5", "utility": "bg-bg-positive-weak", "usage": "없어도 무방 배경"},
    {"name": "fg-positive-contrast", "property": "Foreground", "ref": "palette-green-700", "hex": "#506B3D", "utility": "text-fg-positive-contrast", "usage": "없어도 무방 텍스트"},
  ] },
  { role: "Warning", tokens: [
    {"name": "bg-warning-weak", "property": "Background", "ref": "palette-amber-100", "hex": "#FFF8D6", "utility": "bg-bg-warning-weak", "usage": "대체 가능 배경"},
    {"name": "fg-warning-contrast", "property": "Foreground", "ref": "palette-amber-700", "hex": "#827032", "utility": "text-fg-warning-contrast", "usage": "대체 가능 텍스트"},
  ] },
  { role: "Critical", tokens: [
    {"name": "bg-critical-weak", "property": "Background", "ref": "palette-red-100", "hex": "#FCE8E5", "utility": "bg-bg-critical-weak", "usage": "필수 재료 배지와 이미지 저장 오류 안내 배경"},
    {"name": "fg-critical-contrast", "property": "Foreground", "ref": "palette-red-700", "hex": "#88504B", "utility": "text-fg-critical-contrast", "usage": "필수 재료 텍스트, 이미지 저장 오류 문구 및 실패 토스트 아이콘"},
    {"name": "stroke-critical", "property": "Stroke", "ref": "palette-red-vivid", "hex": "#FF4242", "utility": "border-stroke-critical", "usage": "Textarea 오류 상태 테두리"},
  ] },
  { role: "Informative", tokens: [
    {"name": "bg-informative-weak", "property": "Background", "ref": "palette-blue-100", "hex": "#E8F3FC", "utility": "bg-bg-informative-weak", "usage": "조리법 변경 배경"},
    {"name": "fg-informative-contrast", "property": "Foreground", "ref": "palette-blue-700", "hex": "#3F658C", "utility": "text-fg-informative-contrast", "usage": "조리법 변경 텍스트"},
  ] },
];
