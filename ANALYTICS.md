# 밥핏 Analytics 가이드

> **tracking_version 5** 기준 (2026-12-24 적용)
> 이전 버전과의 차이는 아래 버전 변경 이력을 참고하세요.

## 버전 변경 이력

| tracking_version | 변경 사항 | 비고 |
|---|---|---|
| 1 | 최초 릴리즈 | — |
| 2 | home_version, review_version super property 추가 이전 | — |
| 3 | home_version, review_version 추가; Home CTA Viewed, Replacement Viewed 신규; upload_attempt_id, home_view_id, browser_type 등 속성 보완 | 2026-12-24 |
| 4 | accepted_replacement_count 집계 기준 수정 (AI 치환 수 → 사용자 "있어요" 선택 수); rejected_replacement_count, auto_applied_count 신규; input_type ?? "image" 폴백 제거 (미확인 시 "(not set)") | 2026-12-24 |
| **5** | **`Replacement Viewed.replacement_type`에 `method_change` 구분 추가** (기존 `substitute`로 혼합 집계되던 조리법 변경 카드 분리); **`total_substitute_viewed_count` 신규** (`Personalization Requested`, `Recipe Personalized`); 대체 재료만의 반영률 단일 이벤트 계산 가능 | **2026-12-24** |

**v3 → v4 데이터 비교 시 주의:**
- `accepted_replacement_count`: v3은 AI 치환 수(`substituted_count`와 동일값), v4는 사용자 "있어요" 선택 수 → 직접 비교 불가, tracking_version 필터 필수
- `input_type`: v3에서 "(not set)"이었던 이벤트가 v3에서는 "image"로 기록됐을 수 있음 → 샘플/텍스트 비율 비교 시 주의

**v4 → v5 데이터 비교 시 주의:**
- `Replacement Viewed.replacement_type`: v4에서 조리법 변경 카드(`method_change`, `method_change_fallback` displayState)가 `"substitute"`로 기록됨. v5부터 `"method_change"`로 분리. → `replacement_type = "substitute"` 필터 적용 시 v4 데이터에 조리법 변경 카드가 혼입됨
- `total_substitute_viewed_count`: v4 이전 없음 → `tracking_version ≥ 5` 필터 필수

---

## Mixpanel 기본 연동 현황 (STEP 1 진단)

### 패키지 및 초기화

| 항목 | 상태 |
|------|------|
| 패키지 | `mixpanel-browser@^2.87.0` (package.json) |
| 환경변수 | `NEXT_PUBLIC_MIXPANEL_TOKEN` (`.env.local`, `.gitignore` 제외됨) |
| 초기화 파일 | `lib/mixpanel.ts` |
| 루트 연결 | `app/layout.tsx` → `<MixpanelInit />` 클라이언트 컴포넌트 |
| 클라이언트 전용 | `"use client"` + `typeof window === "undefined"` guard 적용 |
| 중복 초기화 방지 | `instance` 싱글턴 + `initPromise`로 1회만 실행 |
| Strict Mode 중복 | 싱글턴 패턴으로 차단됨 |
| api_host | 기본값 사용 (US 리전 `api.mixpanel.com`) |
| 환경 분리 | `NEXT_PUBLIC_VERCEL_ENV`: `production` / `preview` / `development` 구분 |
| 내부 기기 제외 | `localStorage.bappit_internal = "true"` 수동 설정 → `is_internal: true` |

### autocapture 설정 현황

**현재 상태: 비활성화**

```typescript
mixpanel.init(token, {
  track_pageview: false,   // 자동 페이지뷰 수집 OFF
  persistence: "localStorage",
  debug: process.env.NODE_ENV === "development",
  // autocapture 명시 없음 → v2.x 기본값 false
});
```

mixpanel-browser v2.x에서 `autocapture`는 기본값이 `false`입니다. 현재 비활성화 상태를 의도적으로 유지합니다.

**autocapture 활성화 시 얻을 수 있는 데이터:**
- 버튼·링크 클릭 (자동 DOM 감지)
- 텍스트 입력 필드 상호작용 *(개인정보 위험)*
- 폼 제출

**활성화하지 않는 이유:**
1. 텍스트 입력 필드(레시피 원문, 사용자 의견)에서 PII 수집 위험
2. 기존 커스텀 이벤트와 클릭 이벤트 중복 집계 발생
3. 밥핏의 핵심 행동(재료 선택, 맞춤화 등)은 DOM 감지보다 비즈니스 로직 연동이 필요

**권장 설정:** 현재 비활성화 상태 유지 + 커스텀 이벤트로 모든 핵심 행동 추적.

### UTM 파라미터 수집 (v2.87 소스 검증 결과)

mixpanel-browser v2.87 소스(`mixpanel-core.js`, `utils.js`) 직접 확인 결과:

```
DEFAULT_CONFIG = {
  store_google: true,         // UTM super property 등록 활성
  stop_utm_persistence: false, // UTM 지속 유지 (클리어 안 함)
  save_referrer: true,        // $initial_referrer 저장
  skip_first_touch_marketing: false, // initial_utm_* 저장 활성
}
```

**실제 동작:**

| 시나리오 | 동작 |
|---|---|
| UTM 있는 최초 방문 | `utm_source` 등 → super property 등록 (localStorage `__mps`에 저장); `initial_utm_*` → `people.set_once()` (최초 1회만) |
| UTM 없는 재방문 | `campaignParams()` 반환값 `{}` → `register({})` 실행 → 기존 UTM super property **유지됨** (클리어 안 됨) |
| 다른 UTM으로 재방문 | 새 UTM 값으로 super property **덮어씀** |
| SPA 내 페이지 이동 | URL이 바뀌어도 SDK가 재초기화되지 않음 → 세션 첫 UTM 유지 |

**⚠️ ANALYTICS.md 이전 설명 오류 수정:**  
~~"각 페이지 로드 시점의 UTM 값이 super property로 갱신됨"~~ → 잘못된 설명입니다.  
정확한 동작: **UTM이 있으면 갱신, 없으면 이전 값 유지(지속됨).**

**영향:**  
- UTM 없이 재방문한 사용자도 이전 세션의 `utm_source`를 가진 채로 이벤트 발생 → Mixpanel에서 채널별 집계 시 "마지막 터치" 기준이 됨
- 순수 직접 방문(첫 방문, UTM 없음) 사용자는 UTM 속성 자체가 없음
- **모집 채널별 정확한 분석을 원하면** Mixpanel의 `$initial_referrer` 또는 `initial_utm_source` (People property) 활용 권장
- 별도 UTM 수동 구현 불필요 (SDK가 처리)

---

## 버전 관리

| 상수 | 파일 | 현재값 | 의미 |
|------|------|--------|------|
| `TRACKING_VERSION` | `lib/analytics-config.ts` | `"5"` | 이벤트 수집 구조 버전 |
| `HOME_VERSION` | `lib/analytics-config.ts` | `"v1"` | 홈 화면 UI 버전 |
| `REVIEW_VERSION` | `lib/analytics-config.ts` | `"v1"` | 재료 확인 화면 UI 버전 |

**디자인 개선 전후 비교 방법:**
- 홈 화면만 개선 → `HOME_VERSION`만 `"v2"`로 올린다.
- 재료 확인 화면만 개선 → `REVIEW_VERSION`만 `"v2"`로 올린다.
- Mixpanel Funnel/Insight에서 `home_version = v1` vs `v2`로 세그먼트 분리.

모든 Mixpanel 이벤트에는 Mixpanel super property로 `tracking_version`, `home_version`, `review_version`, `app_version`, `environment`, `is_internal`이 자동 포함됩니다.

---

## 이벤트 전체 목록

### 홈 화면 이벤트

#### Home CTA Viewed
**발생 조건:** 홈 화면의 주요 CTA가 화면에 50% 이상 노출될 때 (탭 활성 상태에서만, 동일 방문 1회)  
**구현:** IntersectionObserver (threshold: 0.5) + document.visibilityState 확인

| 속성 | 타입 | 설명 |
|------|------|------|
| `cta_type` | string | `image_upload` / `text_input` / `sample_recipe` / `service_feedback` |
| `source` | string | `"home"` 고정 |
| `viewport_width` | number | 뷰포트 너비 (px) |
| `viewport_height` | number | 뷰포트 높이 (px) |
| `device_type` | string | `mobile` / `tablet` / `desktop` |
| `home_view_id` | string | 홈 방문 식별자 (마운트마다 새 UUID) |

**중복 방지:** `viewedCtasRef`(Set)로 동일 `home_view_id` 내 CTA별 최초 1회만 기록.

---

#### Home CTA Clicked *(service_feedback 전용)*
**발생 조건:** 헤더 '의견 남기기' 버튼 클릭 시  
**분석 목적:** `Feedback Sheet Opened`와 중복 합산 주의 — Mixpanel에서 이 이벤트는 "클릭" 단위, `Feedback Sheet Opened`는 "시트 열림" 단위. `Service Feedback Submitted`의 모수는 이 이벤트가 아닌 `Home CTA Viewed (cta_type=service_feedback)` 를 사용할 것.

| 속성 | 타입 |
|------|------|
| `cta_type` | `"service_feedback"` |
| `source` | `"home"` |
| `home_view_id` | string |

---

#### Upload Picker Opened
**발생 조건:** 이미지 업로드 카드 클릭 또는 '레시피 올리기' 버튼 클릭

| 속성 | 타입 |
|------|------|
| `cta_type` | `"image_upload"` |
| `source` | `"home"` |
| `home_view_id` | string |

**주의:** 업로드 카드 클릭과 내부 버튼 클릭 중 하나만 발생합니다 (stopPropagation 처리됨).

---

#### Text Input Opened *(신규)*
**발생 조건:** '텍스트로 입력하기' 버튼 클릭 (텍스트 입력 화면 진입 직전)

| 속성 | 타입 |
|------|------|
| `source` | `"home"` |
| `input_type` | `"text"` |
| `cta_type` | `"text_input"` |
| `home_view_id` | string |

---

#### Upload File Selected
**발생 조건:** 이미지 파일 선택창에서 파일을 선택했을 때 (유효성 검사 이전)

| 속성 | 타입 |
|------|------|
| `input_type` | `"image"` |
| `image_count` | number |
| `selection_method` | `"picker"` / `"drop"` |
| `upload_attempt_id` | string |
| `home_view_id` | string |

**실패율 계산 기준:** 이 이벤트가 모수. 같은 `upload_attempt_id`로 `Upload Failed`가 발생했는지 확인.

---

#### Upload Failed *(보완)*
**발생 조건:** 이미지 선택 후 유효성 검사 실패 시

| 속성 | 타입 | 값 예시 |
|------|------|---------|
| `input_type` | `"image"` | — |
| `error_type` | string | `unsupported_format` / `file_too_large` |
| `failure_stage` | string | `"validation"` |
| `image_count` | number | — |
| `file_size_mb` | number | 소수점 2자리 |
| `file_format` | string | MIME 타입 |
| `upload_attempt_id` | string | — |

**현재 미구현 error_type:** `too_many_files` (현재 코드는 MAX_FILES 초과 시 묵시적 truncation, 오류 없음), `compression_failed` / `image_decode_failed` (AI 분석 실패는 `Recipe Extracted` 이벤트로 별도 집계).

---

#### Sample Recipe Started
**발생 조건:** '샘플 레시피로 체험하기' 클릭

| 속성 | 타입 |
|------|------|
| `input_type` | `"sample"` |
| `sample_recipe_id` | string |
| `journey_id` | string |
| `source` | `"home"` |
| `home_view_id` | string |

---

#### Recipe Submitted
**발생 조건:** 이미지 업로드 또는 텍스트 입력 완료 후 분석 화면 이동

| 속성 | 타입 |
|------|------|
| `input_type` | `"image"` / `"text"` |
| `image_count` | number (image만) |
| `recipe_id` | string |
| `journey_id` | string |
| `selection_method` | `"picker"` / `"drop"` (image만) |
| `upload_attempt_id` | string (image만) |
| `home_view_id` | string |

---

### 분석 화면 이벤트

#### Recipe Extracted
**발생 조건:** AI 추출 성공 또는 실패

| 속성 | 타입 |
|------|------|
| `success` | boolean |
| `input_type` | string |
| `recipe_id` | string |
| `journey_id` | string |
| `from_cache` | boolean |
| `source` | string (`"demo"` 등) |
| `ingredient_count` | number (성공 시) |
| `analysis_duration_ms` | number |
| `attempt_id` | string |
| `fail_reason` | string (실패 시) |
| `image_count` | number (image만) |

**AI 처리 시간 계산:** `analysis_duration_ms` 사용. 단, 이미지 압축 시간도 포함됨 (클라이언트 측 측정). 순수 API 시간은 서버 로그에서 별도 확인 필요.

---

#### Analysis Retried
| 속성 | 타입 |
|------|------|
| `fail_reason` | string |
| `attempt` | number |
| `recipe_id` | string |
| `journey_id` | string |
| `auto` | boolean |
| `prev_attempt_id` | string |

---

#### Analysis Exit Clicked
| 속성 | 타입 |
|------|------|
| `fail_reason` | string |
| `recipe_id` | string |
| `journey_id` | string |

---

### 재료 확인 화면 이벤트

#### Ingredient Review Viewed
**발생 조건:** 재료 확인 화면 진입

| 속성 | 타입 |
|------|------|
| `ingredient_count` | number |
| `recipe_id` | string |
| `journey_id` | string |
| `input_type` | string |
| `missing_ingredient_count` | number (복원된 세션의 경우 이전 선택값) |

---

#### Ingredient Selection Changed
| 속성 | 타입 |
|------|------|
| `ingredient_name` | string |
| `category` | string |
| `importance` | string |
| `is_selected` | boolean |
| `excluded_count` | number |
| `recipe_id` | string |
| `journey_id` | string |
| `input_type` | string |

---

#### Replacement Viewed *(신규)*
**발생 조건:** 대체 추천 카드(`data-replacement-id` 속성이 있는 비필수 재료 카드)가 화면에 50% 이상 노출될 때 (동일 레시피 세션 내 카드별 1회)

| 속성 | 타입 | 설명 |
|------|------|------|
| `input_type` | string | — |
| `journey_id` | string | — |
| `recipe_id` | string | — |
| `replacement_id` | string | 재료 ID (개인정보 미포함) |
| `replacement_count` | number | 현재 화면에 노출된 추천 카드 수 |
| `replacement_type` | string | `substitute` / `omit` / `method_change` |
| `missing_ingredient_count` | number | 현재 excluded 재료 수 |

**replacement_type 정의:**
- `substitute`: 대체 재료 추천 (substitute_unconfirmed, substitute_have, substitute_required, substitute_uncertain 상태)
- `omit`: 없어도 무방 또는 생략 가능 (optional, optional_fallback, substitute_omitted 상태)
- `method_change`: 조리법 변경 추천 (method_change, method_change_fallback 상태) ← **v5 신규 분리**

**v4에서 `method_change` 카드가 `substitute`로 기록된 경우:** `tracking_version ≥ 5` 필터를 적용하여 올바르게 분리된 데이터만 사용할 것.

**필수 재료(`essential_missing` 상태)는 추적하지 않음** — 대체 추천이 없는 항목.

---

#### Replacement Status Set
**발생 조건:** 대체 추천에 대한 사용자 선택 (있어요/없어요)

| 속성 | 타입 |
|------|------|
| `ingredient_name` | string |
| `status` | string |
| `recipe_id` | string |
| `journey_id` | string |
| `input_type` | string |
| `replacement_id` | string |

**수용률 계산:** `Replacement Viewed` (노출) → `Replacement Status Set (status=have)` (수용). 단, 사용자가 명시적으로 선택한 경우만. 자동 적용은 없음.

---

#### Personalization Requested
| 속성 | 타입 | 설명 |
|------|------|------|
| `excluded_count` | number | — |
| `missing_ingredient_count` | number | — |
| `selection_change_count` | number | — |
| `review_duration_ms` | number | — |
| `attempt_id` | string | — |
| `recipe_id` | string | — |
| `journey_id` | string | — |
| `input_type` | string | — |
| `total_replacement_viewed_count` | number | 맞춤화 버튼 클릭 시점까지 노출된 고유 추천 카드 수 (전체 타입) |
| `total_substitute_viewed_count` | number | 위 중 대체 재료(`replacement_type=substitute`) 카드만 집계 ← **v5 신규** |

**`review_duration_ms` 주의:** 화면 방치 시간 포함 가능. 백그라운드 전환이 있었다면 과대 측정될 수 있음.

---

#### Personalization Failed
| 속성 | 타입 |
|------|------|
| `error_code` | string |
| `attempt_id` | string |
| `recipe_id` | string |
| `journey_id` | string |
| `input_type` | string |

---

#### Recipe Personalized
| 속성 | 타입 | 설명 |
|------|------|------|
| `excluded_count` | number | — |
| `substituted_count` | number | AI가 대체 재료로 처리한 수 |
| `omitted_count` | number | AI가 생략 처리한 수 |
| `method_changed_count` | number | AI가 조리법 변경 처리한 수 |
| `accepted_replacement_count` | number | 사용자가 "있어요"를 선택한 excluded 재료 수 |
| `rejected_replacement_count` | number | 사용자가 "없어요"를 선택한 excluded 재료 수 |
| `applied_replacement_count` | number | AI가 최종 반영한 총 변경 수 (sub + omit + method) |
| `auto_applied_count` | number | 사용자 "있어요" 없이 AI가 substitute 처리한 수 |
| `total_replacement_viewed_count` | number | 노출된 고유 추천 카드 수 (전체 타입) |
| `total_substitute_viewed_count` | number | 노출된 대체 재료 카드 수만 집계 ← **v5 신규** |
| `recipe_id` | string | — |
| `journey_id` | string | — |
| `input_type` | string | — |
| `from_cache` | boolean | — |
| `attempt_id` | string | — |
| `personalization_duration_ms` | number | — |

---

#### Basic Recipe Saved
| 속성 | 타입 |
|------|------|
| `recipe_id` | string |
| `excluded_count` | number |
| `missing_ingredient_count` | number |
| `selection_change_count` | number |
| `review_duration_ms` | number |
| `journey_id` | string |
| `input_type` | string |

---

### 레시피 카드 화면 이벤트

#### Recipe Card Viewed
| 속성 | 타입 |
|------|------|
| `recipe_id` | string |
| `recipe_type` | `"original"` / `"personalized"` |
| `entry_source` | `"generation"` / `"recipe_book"` |
| `journey_id` | string |
| `input_type` | string |
| `applied_replacement_count` | number |

---

#### Recipe Tab Switched
| 속성 | 타입 |
|------|------|
| `to` | `"original"` / `"personalized"` |
| `recipe_id` | string |

---

#### Recipe Export Requested
| 속성 | 타입 |
|------|------|
| `recipe_type` | string |
| `recipe_id` | string |
| `input_type` | string |
| `journey_id` | string |
| `browser_type` | string |
| `is_in_app_browser` | boolean |

---

#### Recipe Exported
**발생 조건:** 이미지 내보내기 완료 (다운로드 요청 완료 또는 iOS 공유 시트 성공)

| 속성 | 타입 |
|------|------|
| `export_method` | `"share"` / `"download"` |
| `recipe_type` | string |
| `recipe_id` | string |
| `entry_source` | string |
| `journey_id` | string |
| `input_type` | string |
| `pages` | number |
| `browser_type` | string |
| `is_in_app_browser` | boolean |

**⚠️ 측정 한계:** `download` 방식은 브라우저가 실제 갤러리 저장 완료를 콜백으로 알리지 않습니다. 이 이벤트는 "다운로드 요청 완료"를 의미하며, 실제 사용자 갤러리 저장 여부는 확인 불가.

---

#### Recipe Export Failed
| 속성 | 타입 |
|------|------|
| `error_type` | string (`image_generation_failed`) |
| `failure_stage` | string (`image_generation`) |
| `export_method` | string |
| `recipe_type` | string |
| `recipe_id` | string |
| `entry_source` | string |
| `journey_id` | string |
| `input_type` | string |
| `browser_type` | string |
| `is_in_app_browser` | boolean |

**감지 가능한 실패만 집계:** 사용자가 iOS 공유 시트를 직접 취소한 경우(`AbortError`)는 실패로 집계하지 않음.

---

### 피드백 이벤트

#### Feedback Sheet Opened
*(의견 남기기 시트)*
| 속성 | 타입 |
|------|------|
| `source` | string |
| `page` | string |

---

#### Service Feedback Submitted
| 속성 | 타입 |
|------|------|
| `opinion_length` | number |
| `text_length` | number |
| `source` | string |
| `opinion_id` | string |
| *(opinion_text 마스킹 버전)* | — |

---

#### Feedback Viewed / Feedback Rating Selected / Feedback Submitted
레시피 카드 하단 만족도 피드백. `input_type`, `recipe_id`, `recipe_type` 포함.

---

## Journey 흐름 연결

동일한 `journey_id`로 연결되는 이벤트 흐름:

```
① 홈 방문
   └─ Home CTA Viewed (home_view_id)
   └─ Upload Picker Opened (home_view_id) → Upload File Selected (upload_attempt_id)
      └─ Recipe Submitted (journey_id 생성, upload_attempt_id)
         └─ Recipe Extracted (journey_id)
            └─ Ingredient Review Viewed (journey_id)
               └─ Replacement Viewed (journey_id, replacement_id)
               └─ Replacement Status Set (journey_id, replacement_id)
               └─ Personalization Requested (journey_id)
                  └─ Recipe Personalized (journey_id)
                     └─ Recipe Card Viewed (journey_id)
                        └─ Recipe Export Requested (journey_id)
                        └─ Recipe Exported / Recipe Export Failed (journey_id)
                        └─ Feedback Viewed / Feedback Submitted

② 샘플 체험 흐름
   └─ Sample Recipe Started (journey_id A)
      └─ (기존 journey_id A로 계속)
   └─ 직접 제출 시 → Recipe Submitted (journey_id B, 새 UUID)
      (동일 사용자이지만 별개 journey_id — Mixpanel distinct_id로 연결)
```

**새로운 분석 시작 조건:** `processFiles()` 또는 `handleSampleStart()` 호출 시 새 `journeyId = crypto.randomUUID()` 생성.  
**재시도는 같은 journey_id 유지:** `Analysis Retried`의 `prev_attempt_id`로 이전 시도와 연결.

---

## 지표별 계산식

| # | 지표 | 분자 | 분모 | 단위 |
|---|------|------|------|------|
| 01 | 홈 주요 CTA별 노출률 | Home CTA Viewed (cta_type=X) | 홈 방문 (home_view_id distinct) | 방문 |
| 02 | CTA 노출 대비 클릭률 | 클릭 이벤트* | Home CTA Viewed (동일 cta_type) | 방문 |
| 03 | 이미지 선택 대비 제출 전환율 | Recipe Submitted (input_type=image) | Upload File Selected | 시도 |
| 04 | 텍스트 진입 대비 제출 전환율 | Recipe Submitted (input_type=text) | Text Input Opened | 진입 |
| 05 | 샘플 후 직접 제출 전환율 | Recipe Submitted (input_type≠sample) | 동일 distinct_id 중 Sample Recipe Started 있음 | 사용자 |
| 06 | 레시피 제출 후 결과 도달률 | Recipe Card Viewed | Recipe Submitted | journey_id |
| 07 | 첫 결과 도달 시간 중앙값 | Recipe Card Viewed.timestamp − Recipe Submitted.timestamp | — | journey_id |
| 08 | AI 분석 소요 시간 중앙값 | Recipe Extracted.analysis_duration_ms | — | 시도 |
| 09 | 재료 확인 소요 시간 중앙값 | Personalization Requested.review_duration_ms | — | journey_id |
| 10 | 대체 재료 추천 노출률 | Replacement Viewed ≥1 인 journey_id | Ingredient Review Viewed | journey_id |
| 11 | 대체 재료 최종 반영률 | Recipe Personalized.applied_replacement_count > 0 | Replacement Viewed 있음 | journey_id |
| 12 | 맞춤 레시피 도달률 | Recipe Card Viewed (recipe_type=personalized) | Ingredient Review Viewed | journey_id |
| 13 | 이미지 업로드 실패율 | Upload Failed | Upload File Selected | upload_attempt_id |
| 14 | 이미지 내보내기 요청률 | Recipe Export Requested | Recipe Card Viewed | journey_id |
| 14b | 감지 가능한 내보내기 실패율 | Recipe Export Failed | Recipe Export Requested | journey_id |
| 15 | 입력 방식별 만족도 | Feedback Submitted.rating (by input_type) | Feedback Viewed | journey_id |
| 16 | 디자인 개선 전후 전환율 | 지표 06 등 (by home_version/review_version) | — | — |

*CTA별 클릭 이벤트:
- `image_upload` → `Upload Picker Opened`
- `text_input` → `Text Input Opened`
- `sample_recipe` → `Sample Recipe Started`
- `service_feedback` → `Home CTA Clicked (cta_type=service_feedback)`

---

## 핵심 3대 지표 분석 가이드

### 지표 1. 첫 가치 도달 시간 (Time to First Value)

**정의:** 홈 첫 방문 → 최초 레시피 결과 조회까지 걸린 시간

**계산식:**
```
첫 가치 도달 시간 = Recipe Card Viewed.timestamp − Page Viewed (page=home).timestamp
                   (동일 distinct_id, 동일 home_view_id 또는 순서 기준)
```

**이벤트 연결 구조:**
```
Page Viewed (page=home, home_view_id)
  └── Recipe Submitted / Sample Recipe Started (home_view_id + journey_id)
        └── Recipe Card Viewed (journey_id)
```

**활용 이벤트 및 속성:**

| 이벤트 | 활용 속성 | 역할 |
|--------|-----------|------|
| `Page Viewed` | `page="home"`, `home_view_id`, timestamp | 방문 시작점 |
| `Recipe Submitted` | `home_view_id`, `journey_id`, `input_type` | 중간 연결 |
| `Sample Recipe Started` | `home_view_id`, `journey_id` | 샘플 경로 연결 |
| `Recipe Card Viewed` | `journey_id`, `input_type`, timestamp | 도달 시점 |

**코드 변경 내역:** `Page Viewed` 이벤트를 홈 마운트 시 `home_view_id`와 함께 추가 (기존 `trackPageView` 함수 활용).

**기존 데이터 활용 범위:**
- tracking_version ≥ 3: `home_view_id`가 있어 `Recipe Submitted` → `Recipe Card Viewed` 구간 계산 가능
- tracking_version ≥ 4 (현재): `Page Viewed (page=home)` → `Recipe Card Viewed` 전체 구간 계산 가능

**Mixpanel 보고서 설정 (Funnels):**

1. Funnels 보고서 생성
2. Step 1: `Page Viewed` where `page = "home"`
3. Step 2: `Recipe Card Viewed`
4. Conversion window: 30분 또는 1시간 (세션 단위)
5. Metric: "Time to Convert" → Median (중앙값)
6. Breakdown: `input_type` on Step 2 (sample / image / text)
7. 미완료자 집계: Funnel에서 "Drop-off" 별도 확인

**측정 한계:**
- 세션 중단 후 재방문 시 같은 `home_view_id`가 없어 별개 방문으로 계산됨
- 샘플 체험 후 직접 제출로 전환하는 경우 별개 `journey_id` → Funnel에서 하나의 흐름으로 보이지 않음
- 백그라운드 탭 방문 시 `Page Viewed`가 발생하지 않을 수 있음 (visibilityState 확인 없이 발생)

---

### 지표 2. 대체 재료 추천 반영률 (Replacement Adoption Rate)

**정의:** 사용자에게 노출된 대체 재료 추천 항목 중 최종 레시피에 반영된 비율 (대체만, 생략·조리법 변경 제외)

#### 계산식

```
대체 재료 반영률(%) = Recipe Personalized.substituted_count
                     ÷ Recipe Personalized.total_substitute_viewed_count × 100

(tracking_version ≥ 5 필터 필수)
```

전체 추천(대체 + 생략 + 조리법 변경) 반영률이 필요한 경우:
```
전체 반영률(%) = Recipe Personalized.applied_replacement_count
                ÷ Recipe Personalized.total_replacement_viewed_count × 100
```

#### 추천 타입별 집계 구조

| 추천 타입 | `Replacement Viewed.replacement_type` | 반영 여부 속성 | 집계 필드 |
|-----------|---------------------------------------|----------------|-----------|
| 대체 재료 | `substitute` | `verdict.judgement = "substitute"` | `substituted_count` |
| 생략 | `omit` | `verdict.judgement = "optional"` | `omitted_count` |
| 조리법 변경 | `method_change` | `verdict.judgement = "method_change"` | `method_changed_count` |

#### 세부 분석 가능 지표

| 지표 | 계산식 | 필터 조건 |
|------|--------|-----------|
| 대체 재료 반영률 | `substituted_count / total_substitute_viewed_count` | `total_substitute_viewed_count > 0` |
| 전체 반영률 | `applied_replacement_count / total_replacement_viewed_count` | `total_replacement_viewed_count > 0` |
| 사용자 직접 수용률 | `accepted_replacement_count / total_substitute_viewed_count` | `total_substitute_viewed_count > 0` |
| 사용자 직접 거절률 | `rejected_replacement_count / total_substitute_viewed_count` | `total_substitute_viewed_count > 0` |
| 자동 적용 비율 | `auto_applied_count / substituted_count` | `substituted_count > 0` |

#### 속성 정의

| 속성 | 이벤트 | 의미 |
|------|--------|------|
| `total_substitute_viewed_count` | `Recipe Personalized`, `Personalization Requested` | 노출된 대체 재료 카드 수 (replacement_type=substitute만) ← v5 신규 |
| `total_replacement_viewed_count` | `Recipe Personalized`, `Personalization Requested` | 노출된 전체 추천 카드 수 (substitute + omit + method_change) |
| `substituted_count` | `Recipe Personalized` | AI가 대체 처리한 수 |
| `omitted_count` | `Recipe Personalized` | AI가 생략 처리한 수 |
| `method_changed_count` | `Recipe Personalized` | AI가 조리법 변경 처리한 수 |
| `applied_replacement_count` | `Recipe Personalized` | AI가 반영한 총 변경 수 (sub + omit + method) |
| `accepted_replacement_count` | `Recipe Personalized` | 사용자가 "있어요"를 명시적으로 선택한 수 |
| `rejected_replacement_count` | `Recipe Personalized` | 사용자가 "없어요"를 명시적으로 선택한 수 |
| `auto_applied_count` | `Recipe Personalized` | 사용자 명시 없이 AI가 substitute 처리한 수 |

#### 코드 변경 내역 (v4 → v5)

1. `Replacement Viewed.replacement_type`: `method_change`, `method_change_fallback` displayState를 `"substitute"`에서 `"method_change"`로 분리
2. `viewedReplacementsRef`: `Set<string>` → `Map<string, "substitute" | "omit" | "method_change">`로 변경하여 타입별 카운트 가능
3. `total_substitute_viewed_count` 신규 추가: `Personalization Requested` 및 `Recipe Personalized` 세 경로(API/캐시/데모) 모두 적용

#### 기존 데이터 활용 범위

- tracking_version ≤ 3: `Replacement Viewed` 이벤트 존재, 고유 카운트 별도 집계 필요
- tracking_version 4: `total_replacement_viewed_count` 단일 이벤트 계산 가능, 단 `method_change` 카드가 `substitute`에 혼입됨
- tracking_version ≥ 5: `total_substitute_viewed_count`로 대체 재료만의 반영률 단일 이벤트 계산 가능

#### Mixpanel 보고서 설정

**대체 재료 반영률 (Insights):**
1. Insights 보고서 생성
2. Metric A: `Recipe Personalized` → `substituted_count` (평균)
3. Metric B: `Recipe Personalized` → `total_substitute_viewed_count` (평균)
4. Formula: A ÷ B × 100 → 대체 재료 반영률(%)
5. Filter: `total_substitute_viewed_count > 0` **AND** `tracking_version = "5"`
6. Breakdown: `input_type` (sample / image / text)

**사용자 직접 수용률 vs 자동 적용 비율 (Insights):**
1. Metric A: `accepted_replacement_count / total_substitute_viewed_count` (Formula)
2. Metric B: `auto_applied_count / substituted_count` (Formula)
3. 두 값이 더해지면 사용자 명시 + 자동의 전체 대체 처리율

**추천 타입별 노출 분포 (Insights):**
1. `Replacement Viewed` count → Breakdown by `replacement_type`
2. `substitute` / `omit` / `method_change` 비율 확인
3. Filter: `tracking_version = "5"` (v5부터 method_change 정확히 분리됨)

**개선 전후 반영률 비교:**
1. `review_version` breakdown으로 UI 개선 전후 반영률 차이 확인
2. `tracking_version = "5"` 필터 필수 (v4 이전과 혼합 비교 금지)

#### 측정 한계

- `total_substitute_viewed_count`는 맞춤화 버튼 클릭 시점의 스냅샷. 사용자가 excluded를 되돌려 카드가 사라진 후 다시 추가한 경우 중간 값이 Map에 남아 있을 수 있음
- `substituted_count`는 AI 판정 기준. 사용자가 노출된 카드 모두에 "없어요"를 눌러도 AI가 대체를 적용한 경우(`auto_applied_count`) 분자에 포함됨
- `auto_applied_count`: 사용자가 명시적으로 선택하지 않은 경우로, 자동 처리 비율이 높으면 반영률의 의미가 희석됨
- 결과 미완료(맞춤화 버튼을 누르지 않은) 세션은 집계에서 제외됨 (`Recipe Personalized` 발생 시에만 집계)

---

### 지표 3. 긍정 피드백 비율 (Positive Feedback Rate)

**정의:** 평가를 완료한 사용자 중 긍정 평가 비율

**계산식:**
```
긍정 피드백 비율(%) = Feedback Submitted (rating=positive) distinct_id 수
                     ÷ Feedback Submitted (all ratings) distinct_id 수 × 100
```

**활용 이벤트 및 속성:**

| 이벤트 | 속성 | 활용 |
|--------|------|------|
| `Feedback Submitted` | `rating: "positive" | "negative"`, `input_type`, `recipe_type`, `recipe_id` | 최종 제출 평가 (분자/분모) |
| `Feedback Rating Selected` | `rating`, `is_re_selection`, `previous_rating`, `input_type` | 평가 변경 추적 |
| `Feedback Viewed` | `recipe_type`, `input_type` | 노출 대비 제출률 계산 |

**코드 변경 없음** — 기존 이벤트로 계산 가능.

**최종 평가 기준 처리:**
- `Feedback Rating Selected.is_re_selection = true` → 사용자가 평가 변경
- `Feedback Submitted.rating` → 최종 제출된 평가 (변경 반영됨)
- `saveStoredFeedback()` → 클라이언트 측 덮어쓰기로 최신 선택 유지
- 분석 기준: `Feedback Submitted.rating` 사용 시 자동으로 최종 평가 기준

**Mixpanel 보고서 설정 (Insights):**

1. **긍정 피드백 비율:**
   - Insight: `Feedback Submitted` total → Breakdown by `rating`
   - Pie chart: positive vs negative 비율
   - Filter: `rating is set`

2. **입력 방식별 비교:**
   - Breakdown: `input_type` (sample / image / text)
   - 충분한 샘플 확보 필요 (각 타입 최소 30건 권장)

3. **노출 대비 제출률 (참여율):**
   - Funnel: `Feedback Viewed` → `Feedback Rating Selected` → `Feedback Submitted`
   - 각 단계 이탈률 확인

4. **평가 변경 패턴:**
   - Insight: `Feedback Rating Selected` where `is_re_selection = true`
   - Breakdown: `previous_rating` → `rating` 변경 방향 확인

**측정 한계:**
- 평가를 선택(`Feedback Rating Selected`)했으나 제출(`Feedback Submitted`)하지 않은 사용자: 분모에서 제외됨 → 실제 의도보다 긍정 피드백 비율이 왜곡될 수 있음
- 동일 레시피 재방문 시 이전 평가가 복원되어 중복 제출 가능 → `recipe_id` + `distinct_id`로 중복 제거 권장

---

1. **review_duration_ms**: 화면 방치, 백그라운드 전환 시 과대 측정될 수 있습니다. `visibilitychange` 기반 보정이 없으므로 중앙값(median) 사용을 권장합니다.

2. **Recipe Exported (download)**: 실제 갤러리 저장 여부 미확인 — "다운로드 요청 완료" 의미.

3. **restricted_ingredient_count**: 현재 버전의 UI에 "못 먹어요" 명시적 선택 기능이 없어 미수집. 모든 `excluded` 재료는 "없어요" 처리.

4. **upload_attempt_id ↔ journey_id 연결**: `Upload Picker Opened`는 `journey_id` 생성 이전에 발생합니다. `upload_attempt_id`로 `Upload File Selected`와 `Recipe Submitted`를 연결하세요.

5. **too_many_files 오류**: 현재 코드에서 MAX_FILES(3장) 초과 시 묵시적 truncation이 발생하며 `Upload Failed` 이벤트가 발생하지 않습니다.

6. **샘플 체험 후 직접 제출**: 별도 `journey_id`를 사용하므로 Mixpanel Funnel에서 연결되지 않습니다. 동일 `distinct_id`를 기준으로 별도 분석하세요.

7. **input_type 연속성**: `journey_id`가 sessionStorage(`recipe-store`)에 저장되므로 새로고침·뒤로가기에서도 유지됩니다. 샘플 체험 후 새 레시피 제출 시 `processFiles()`에서 새 `journeyId`가 생성되므로 이전 `sample` 값이 덮어쓰이지 않습니다.

8. **Recipe Personalized 경로별 커버리지**: 세 가지 경로(API 성공 / 캐시 히트 / 데모 레시피) 모두 `computeReplacementCounts()` 공통 헬퍼를 사용하여 동일한 기준으로 집계됩니다.
   - `accepted_replacement_count`: `replacementStatus[id] === "have"` 인 excluded 재료 수 (사용자가 명시적으로 "있어요" 선택)
   - `rejected_replacement_count`: `replacementStatus[id] === "dont_have"` 인 excluded 재료 수
   - `applied_replacement_count`: `verdict.changes`의 모든 변경 수 (sub + omit + method)
   - `auto_applied_count`: AI가 substitute 처리했으나 `replacementStatus`가 `"unconfirmed"`인 수

9. **autocapture 비활성화**: 텍스트 입력 필드(레시피 원문, 사용자 의견) PII 수집 위험 및 커스텀 이벤트와 중복 방지를 위해 의도적으로 비활성화 상태를 유지합니다.

10. **UTM 지속 동작**: 소스 검증 결과, UTM 없는 재방문 시 이전 UTM 값이 클리어되지 않고 유지됩니다. 채널별 분석에서는 `initial_utm_source` (People property) 사용을 권장합니다.

11. **AnalyzingPage input_type 폴백**: `/analyzing/[id]` 화면은 UI 로직(토스트, 분기문)이 `inputType` 변수에 의존하므로 `?? "image"` 폴백이 유지됩니다. 이 화면은 정상 플로우에서 항상 `pending` 상태와 함께 진입하므로 실제 영향은 없습니다.

---

## Mixpanel에서 추가 구성이 필요한 보고서

1. **홈 CTA Funnel**: `Home CTA Viewed` → 클릭 이벤트 → `Recipe Submitted` → `Recipe Card Viewed`
2. **대체 재료 수용 Funnel**: `Replacement Viewed` → `Replacement Status Set` → `Recipe Personalized`
3. **입력 방식별 만족도**: `Feedback Submitted` breakdown by `input_type`
4. **디자인 버전 비교**: `home_version` / `review_version`으로 세그먼트 분리 후 전환율 비교
5. **내보내기 실패 브라우저별 분포**: `Recipe Export Failed` breakdown by `browser_type`, `is_in_app_browser`
6. **is_internal 필터**: 내부 테스트 기기 제외용 (`is_internal = false` 필터 기본 적용 권장)
