# 밥핏 Mixpanel 이벤트 정의서

> 프로덕트 디자이너 및 비개발 직군을 위한 한글 가이드입니다.  
> 마지막 업데이트: 2026-12-21 · tracking_version 2

---

## 목차

1. [전역 속성 (Super Properties)](#1-전역-속성-super-properties)
2. [전체 이벤트 목록 & 중요도](#2-전체-이벤트-목록--중요도)
3. [이벤트 상세 설명](#3-이벤트-상세-설명)
4. [핵심 사용자 퍼널 & 경로 분류](#4-핵심-사용자-퍼널--경로-분류)
5. [선행 지표 & 후행 지표 측정 방법](#5-선행-지표--후행-지표-측정-방법)
6. [Mixpanel 보고서 설정 가이드](#6-mixpanel-보고서-설정-가이드)
7. [데이터 신뢰도 & 주의사항](#7-데이터-신뢰도--주의사항)
8. [이미지 저장 측정 한계 & 정의](#8-이미지-저장-측정-한계--정의)
9. [실제 배포 후 직접 확인해야 하는 항목](#9-실제-배포-후-직접-확인해야-하는-항목)

---

## 1. 전역 속성 (Super Properties)

모든 이벤트에 자동으로 포함됩니다.

| 속성명 | 설명 | 예시 값 |
|---|---|---|
| `environment` | 서비스 환경 | `"production"`, `"preview"`, `"development"` |
| `app_version` | 배포 버전 (깃 커밋 SHA 앞 7자리) | `"f566731"`, `"local"` (로컬 개발) |
| `tracking_version` | 이벤트 스키마 버전 | `"2"` |
| `is_internal` | 개발자 테스트 기기 여부 | `false` (기본값), `true` (명시적 설정 시) |

> **`is_internal` 설정 방법**: 개발자가 본인 기기의 브라우저 콘솔에서 `localStorage.setItem("bappit_internal", "true")` 실행 후 새로고침. 실제 사용자를 자동으로 internal로 분류하지 않습니다.

> **분석 필수 필터**: 모든 대시보드에서 `environment = "production"` AND `is_internal = false` 로 필터링하세요.

---

## 2. 전체 이벤트 목록 & 중요도

| P | 이벤트명 | 한글 명칭 | 발생 시점 |
|---|---|---|---|
| **P0** | Recipe Submitted | 레시피 분석 요청 | 이미지/텍스트 제출 → 분석 화면 이동 |
| **P0** | Sample Recipe Started | 샘플 체험 시작 | 홈 "샘플 레시피로 체험하기" 버튼 클릭 |
| **P0** | Recipe Card Viewed | 레시피 카드 조회 | 레시피 결과 화면 최초 진입 |
| **P0** | Recipe Exported | 이미지 저장 완료 | 이미지 다운로드/공유 성공 |
| **P1** | Recipe Extracted | 레시피 추출 완료/실패 | AI 분석 결과 (성공/실패 모두) |
| **P1** | Ingredient Review Viewed | 재료 확인 화면 진입 | 추출 성공 후 재료 목록 화면 |
| **P1** | Personalization Requested | 맞춤 레시피 요청 | AI 호출 직전 |
| **P1** | Recipe Personalized | 맞춤 레시피 생성 완료 | 맞춤화 AI 성공 |
| **P1** | Personalization Failed | 맞춤 레시피 실패 | 맞춤화 AI 실패 |
| **P1** | Recipe Export Failed | 이미지 저장 실패 | 이미지 생성·저장 중 오류 |
| **P1** | Analysis Retried | 분석 재시도 | 추출 실패 후 재시도 |
| **P1** | Analysis Exit Clicked | 분석 중 나가기 | 오류 화면에서 홈 이동 |
| **P2** | Page Viewed | 페이지 조회 | 각 페이지 접속 |
| **P2** | Onboarding Viewed | 온보딩 노출 | 홈 최초 방문 시 온보딩 시트가 열림 |
| **P2** | Onboarding Started | 온보딩 시작하기 | 온보딩 "시작하기" 클릭 |
| **P2** | Onboarding Dismissed | 온보딩 닫기 | "시작하기" 이외의 방법으로 종료 |
| **P2** | Upload Picker Opened | 파일 선택 창 열기 | 이미지 업로드 버튼 클릭 |
| **P2** | Upload File Selected | 파일 선택 완료 | 이미지 선택 |
| **P2** | Upload Failed | 업로드 실패 | 파일 형식·크기 오류 |
| **P2** | Basic Recipe Saved | 기본 레시피 저장 | "원본 레시피대로 정리하기" |
| **P2** | Ingredient Selection Changed | 재료 선택 변경 | 없는 재료 선택/해제 |
| **P2** | Replacement Status Set | 대체 재료 보유 설정 | 대체 재료 유무 선택 |
| **P2** | Recipe Tab Switched | 레시피 탭 전환 | 기본↔맞춤 탭 전환 |
| **P2** | Recipe Export Requested | 이미지 저장 버튼 클릭 | 저장 버튼 클릭 (시도) |
| **P2** | Recipe Edit Clicked | 재료 다시 선택 | 카드에서 재료 편집 |
| **P2** | Recipe Restarted | 처음부터 시작 | 카드에서 처음으로 |
| **P2** | Feedback Viewed | 피드백 섹션 노출 | 피드백 버튼 50% 이상 보임 |
| **P2** | Feedback Rating Selected | 피드백 평가 선택 | 👍/👎 클릭 |
| **P2** | Feedback Submitted | 피드백 제출 | 의견 텍스트 전송 |

> **P0**: 선행·후행 지표 직접 측정 / **P1**: 이탈·오류 원인 파악 / **P2**: 세부 행동 분석

---

## 3. 이벤트 상세 설명

---

### P0 · Recipe Submitted — 레시피 분석 요청

**발생 조건**: 이미지 또는 텍스트를 제출하여 분석 화면으로 이동하는 순간

| 속성 | 설명 | 예시 |
|---|---|---|
| `input_type` | 입력 방식 | `"image"`, `"text"` |
| `image_count` | 이미지 수 (이미지 입력 시) | `1`, `2` |
| `recipe_id` | 레시피 고유 ID | `"07d43d40-..."` |
| `journey_id` | 이 분석 흐름의 식별자 | `"a1b2c3-..."` |

**분석 목적**: 일별 레시피 제출 수, 이미지 vs 텍스트 비율, 방문 대비 제출 전환율

**권장 집계**: Total Events

---

### P0 · Sample Recipe Started — 샘플 체험 시작

**발생 조건**: 홈 화면에서 "샘플 레시피로 체험하기" 버튼 클릭 시 (분석 화면을 거치지 않고 재료 확인 화면으로 바로 이동)

| 속성 | 설명 | 예시 |
|---|---|---|
| `input_type` | 입력 방식 | 항상 `"sample"` |
| `sample_recipe_id` | 사전 등록된 샘플 ID | `"one_pan_napolitan"` |
| `journey_id` | 이 체험 흐름의 식별자 | `"a1b2c3-..."` |

**분석 목적**: 홈 → 샘플 체험 전환율, 샘플 사용자의 맞춤화·저장 행동 비교

**권장 집계**: Total Events / Unique Users

> 📌 **샘플 흐름 주의**: `Recipe Submitted`, `Recipe Extracted`는 발생하지 않습니다. `journey_id`로 `Ingredient Review Viewed` → `Recipe Personalized` → `Recipe Exported` 흐름 추적이 가능합니다.

---

### P0 · Recipe Card Viewed — 레시피 카드 조회

**발생 조건**: 레시피 결과 화면(`/recipe/[id]/card`)에 진입할 때

| 속성 | 설명 | 예시 |
|---|---|---|
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `recipe_type` | 조회 중인 레시피 종류 | `"original"` (기본), `"personalized"` (맞춤) |
| `entry_source` | 진입 경로 | `"generation"` (신규 생성), `"recipe_book"` (재열람, 미구현) |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |

**분석 목적**: 선행 지표 (맞춤 레시피 결과 도달률), 진입 경로 분석

**권장 집계**: 선행 지표 측정 시 `recipe_type = "personalized"` 필터 적용

> ⚠️ **중복 주의**: 페이지 새로고침 시 재발생합니다. Funnel에서 `Performed conversion: at most once per user` 옵션을 활성화하세요.

> ⚠️ **현재 `entry_source`**: 레시피북 기능이 없으므로 항상 `"generation"`입니다. 레시피북 출시 후 `"recipe_book"` 값이 추가됩니다.

---

### P0 · Recipe Exported — 이미지 저장 완료

**발생 조건**: 이미지 저장/공유가 기술적으로 성공한 시점. 실제 기기 저장 완료 여부는 확인 불가 (8절 참고)

| 속성 | 설명 | 예시 |
|---|---|---|
| `export_method` | 저장 방식 | `"share"` (iOS 공유 시트), `"download"` (파일 다운로드) |
| `recipe_type` | 저장한 레시피 종류 | `"original"`, `"personalized"` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `entry_source` | 진입 경로 | `"generation"` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |
| `pages` | 저장된 이미지 수 | `1` |

**분석 목적**: 후행 지표 (이미지 저장률), 공유 vs 다운로드 비율

**권장 집계**: Total Events (사용자당 여러 번 가능)

---

### P1 · Recipe Extracted — 레시피 추출 완료/실패

**발생 조건**: AI 분석이 끝났을 때 (성공/실패 모두 기록)

| 속성 | 설명 | 예시 |
|---|---|---|
| `success` | 성공 여부 | `true`, `false` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |
| `input_type` | 입력 방식 | `"image"`, `"text"` |
| `image_count` | 이미지 수 | `1` |
| `attempt_id` | 이번 시도 고유 ID | `"b2c3d4-..."` |
| `analysis_duration_ms` | 분석 소요 시간 (ms) | `15230` |
| `from_cache` | 캐시 재사용 여부 (성공 시) | `true`, `false` |
| `source` | 결과 출처 (데모 시) | `"demo"` |
| `status` | AI 분석 상태 (성공 시) | `"complete"` |
| `ingredient_count` | 인식된 재료 수 (성공 시) | `11` |
| `fail_reason` | 실패 원인 코드 (실패 시) | 아래 참고 |

**fail_reason 값**:

| 값 | 의미 |
|---|---|
| `service_unavailable` | Gemini API 서버 과부하 |
| `quota_exceeded` | API 무료 사용 한도 초과 |
| `gemini_timeout` | AI 응답 시간 초과 |
| `steps_normalization_failed` | 조리 순서 형식 오류 |
| `unreadable` | 이미지 인식 불가 |
| `api_key_missing` / `api_key_invalid` | API 설정 오류 |
| `model_not_found` | AI 모델 설정 오류 |
| `content_blocked` | 이미지 콘텐츠 차단 |
| `extraction_failed` | 기타 오류 |

**AI 분석 성공률 계산**: `success:true` 건수 / 전체 건수 (단, `from_cache:false`만 필터 시 순수 AI 성공률)

---

### P1 · Ingredient Review Viewed — 재료 확인 화면 진입

| 속성 | 설명 | 예시 |
|---|---|---|
| `ingredient_count` | 재료 개수 | `11` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |

---

### P1 · Personalization Requested — 맞춤 레시피 요청

| 속성 | 설명 | 예시 |
|---|---|---|
| `excluded_count` | 없는 재료 수 | `2` |
| `attempt_id` | 이번 요청 고유 ID | `"b2c3d4-..."` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |

---

### P1 · Recipe Personalized — 맞춤 레시피 생성 완료

| 속성 | 설명 | 예시 |
|---|---|---|
| `excluded_count` | 없는 재료 수 | `2` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |
| `from_cache` | 캐시 재사용 여부 | `true`, `false` |
| `source` | 출처 (데모 시) | `"demo"` |
| `attempt_id` | 요청 고유 ID | `"b2c3d4-..."` |
| `personalization_duration_ms` | 처리 소요 시간 (ms) | `2300` |
| `substituted_count` | 대체 재료 적용 수 (AI 경로) | `1` |
| `omitted_count` | 생략된 재료 수 (AI 경로) | `1` |
| `method_changed_count` | 조리 방법 변경 수 (AI 경로) | `0` |

---

### P1 · Personalization Failed — 맞춤 레시피 실패

| 속성 | 설명 | 예시 |
|---|---|---|
| `error_code` | 오류 코드 | `"verdict_failed"`, `"network_error"`, `"quota_exceeded"` |
| `attempt_id` | 요청 고유 ID | `"b2c3d4-..."` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |

---

### P1 · Recipe Export Failed — 이미지 저장 실패

**발생 조건**: `html-to-image` 라이브러리 오류 등 이미지 생성 단계에서 예외 발생 시. 사용자가 공유 취소(AbortError)한 경우는 발생하지 않음.

| 속성 | 설명 | 예시 |
|---|---|---|
| `fail_reason` | 실패 이유 | `"export_error"` |
| `recipe_type` | 레시피 종류 | `"original"`, `"personalized"` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `entry_source` | 진입 경로 | `"generation"` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |

---

### P1 · Analysis Retried — 분석 재시도

| 속성 | 설명 | 예시 |
|---|---|---|
| `fail_reason` | 직전 실패 원인 | `"service_unavailable"` |
| `attempt` | 재시도 횟수 | `1`, `2` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |
| `auto` | 자동 재시도 여부 | `true` (자동), 없으면 수동 |
| `prev_attempt_id` | 직전 실패 시도 ID | `"a1b2c3-..."` |

---

### P1 · Analysis Exit Clicked — 분석 중 나가기

| 속성 | 설명 | 예시 |
|---|---|---|
| `fail_reason` | 실패 원인 코드 | `"service_unavailable"` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |

---

### P2 · Page Viewed — 페이지 조회

| 속성 | 설명 | 예시 |
|---|---|---|
| `page` | 페이지 경로 | `"/"`, `"/analyzing/[id]"`, `"/recipe/[id]/card"` |

---

### P2 · Onboarding Viewed — 온보딩 노출

> 홈에서 온보딩 시트를 띄우지 않아 현재 수집되지 않음 (`home_version` v2부터).

홈 방문당 최대 1회. 시트가 실제로 열렸을 때 기록한다(재렌더링·재마운트로 중복되지 않음).

| 속성 | 설명 | 예시 |
|---|---|---|
| `source` | 노출 위치 | `"home"` |
| `home_view_id` | 홈 방문 식별자 (Page Viewed·Home CTA와 연결) | UUID |

### P2 · Onboarding Started — 온보딩 시작하기

> 홈에서 온보딩 시트를 띄우지 않아 현재 수집되지 않음 (`home_version` v2부터).

"시작하기" 클릭 시 1회. **레시피 이용 시작(Recipe Submitted 등)으로 집계하지 않는다.** 이미지 업로드 창은 열리지 않는다.

| 속성 | 설명 | 예시 |
|---|---|---|
| `source` | 노출 위치 | `"home"` |
| `home_view_id` | 홈 방문 식별자 | UUID |

### P2 · Onboarding Dismissed — 온보딩 닫기

> 홈에서 온보딩 시트를 띄우지 않아 현재 수집되지 않음 (`home_version` v2부터).

"시작하기" 이외의 방법으로 종료했을 때 1회. 한 방문에서 Started와 Dismissed는 둘 중 하나만 기록된다.

| 속성 | 설명 | 예시 |
|---|---|---|
| `source` | 노출 위치 | `"home"` |
| `home_view_id` | 홈 방문 식별자 | UUID |
| `dismiss_method` | 종료 방식 | `"backdrop"` · `"swipe"` · `"escape"` (닫기 버튼 제거로 `"close_button"`은 더 이상 발생하지 않음) |

---

### P2 · Upload Picker Opened — 파일 선택 창 열기

속성 없음. 클릭 행동 측정용.

---

### P2 · Upload File Selected — 파일 선택 완료

| 속성 | 설명 | 예시 |
|---|---|---|
| `image_count` | 선택한 이미지 수 | `1`, `2` |

---

### P2 · Upload Failed — 업로드 실패

| 속성 | 설명 | 예시 |
|---|---|---|
| `error_code` | 오류 코드 | `"invalid_type"`, `"file_too_large"` |
| `error_stage` | 오류 발생 단계 | `"validation"` |
| `image_count` | 선택 시도한 이미지 수 | `1` |

---

### P2 · Basic Recipe Saved — 기본 레시피 저장

| 속성 | 설명 | 예시 |
|---|---|---|
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |
| `excluded_count` | 없는 재료 수 | `0`, `2` |
| `journey_id` | 분석 흐름 식별자 | `"a1b2c3-..."` |

---

### P2 · Ingredient Selection Changed — 재료 선택 변경

| 속성 | 설명 | 예시 |
|---|---|---|
| `ingredient_name` | 재료 이름 | `"소시지"` |
| `importance` | 재료 중요도 | `"essential"`, `"substitutable"`, `"optional"` |
| `is_selected` | 선택 추가 여부 | `true` (선택), `false` (해제) |
| `excluded_count` | 현재 없는 재료 수 | `2` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |

---

### P2 · Replacement Status Set — 대체 재료 보유 설정

| 속성 | 설명 | 예시 |
|---|---|---|
| `ingredient_name` | 재료 이름 | `"굴소스"` |
| `status` | 보유 여부 | `"have"`, `"dont_have"` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |

---

### P2 · Recipe Tab Switched — 레시피 탭 전환

| 속성 | 설명 | 예시 |
|---|---|---|
| `to` | 전환한 탭 | `"original"`, `"personalized"` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |

---

### P2 · Recipe Export Requested — 이미지 저장 버튼 클릭

**발생 시점**: 저장 버튼을 클릭하는 순간 (이미지 생성 전)

| 속성 | 설명 | 예시 |
|---|---|---|
| `recipe_type` | 레시피 종류 | `"original"`, `"personalized"` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |

> `Recipe Export Requested` 대비 `Recipe Exported` = 버튼 클릭 → 완료 전환율

---

### P2 · Recipe Edit Clicked — 재료 다시 선택

| 속성 | 설명 | 예시 |
|---|---|---|
| `recipe_type` | 현재 보던 레시피 탭 | `"original"`, `"personalized"` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |

---

### P2 · Recipe Restarted — 처음부터 시작

| 속성 | 설명 | 예시 |
|---|---|---|
| `recipe_type` | 현재 보던 레시피 탭 | `"original"`, `"personalized"` |
| `exported` | 이미지를 저장했는지 | `true`, `false` |
| `recipe_id` | 레시피 ID | `"07d43d40-..."` |

---

### P2 · Feedback Viewed / Feedback Rating Selected / Feedback Submitted (Mixpanel 전용)

Amplitude에 미전송. 개인정보 보호: `Feedback Submitted`에서 의견 원문 미수집, 길이(`opinion_length`)만 수집.

**Feedback Submitted 속성**: `rating`, `opinion_length`, `recipe_type`, `recipe_id`, `result_id`

---

## 4. 핵심 사용자 퍼널 & 경로 분류

### 실제 존재하는 사용자 경로

**경로 A: 기본 레시피 경로** (모든 재료 보유 or 원본 선택)
```
Recipe Submitted
  → Recipe Extracted (success:true)
  → Ingredient Review Viewed
  → Basic Recipe Saved
  → Recipe Card Viewed (recipe_type:"original", entry_source:"generation")
  → Recipe Exported
```

**경로 B: 맞춤 레시피 경로** (없는 재료 있음)
```
Recipe Submitted
  → Recipe Extracted (success:true)
  → Ingredient Review Viewed
  → Personalization Requested
  → Recipe Personalized
  → Recipe Card Viewed (recipe_type:"personalized", entry_source:"generation")
  → Recipe Exported
```

**경로 C: 맞춤 → 기본 탭 전환**
```
Recipe Card Viewed (recipe_type:"personalized")
  → Recipe Tab Switched (to:"original")
  [탭 전환은 Recipe Card Viewed 재발생 없음]
```

**경로 D: AI 분석 실패 & 재시도**
```
Recipe Extracted (success:false)
  → Analysis Retried
  → Recipe Extracted (success:true 또는 false)
```

**경로 E: 분석 실패 후 이탈**
```
Recipe Extracted (success:false)
  → Analysis Exit Clicked
```

**레시피북 재열람 경로**: 현재 미구현. 출시 후 `entry_source:"recipe_book"`, 새로운 `journey_id`로 측정.

---

### 경로별 Funnel 해석 기준

| 현상 | 올바른 해석 |
|---|---|
| `Basic Recipe Saved` 후 `Recipe Card Viewed` 없음 | ❌ 이탈 아님 — 기본 레시피 경로의 정상 흐름 |
| `Personalization Requested` 없이 `Recipe Card Viewed` 존재 | 경로 A(기본 레시피)로 도달 |
| `Recipe Tab Switched` 존재 | 맞춤→기본 탭 전환. 이탈 아님 |
| `Recipe Card Viewed` 재발생 | 페이지 새로고침. `journey_id`로 그룹화 |
| 경로 B인데 선행 지표 Funnel에서 이탈 | Personalization Failed 확인 필요 |

---

## 5. 선행 지표 & 후행 지표 측정 방법

### 선행 지표 — 맞춤 레시피 결과 도달률

```
분자: Recipe Card Viewed (recipe_type="personalized") Unique Users
분모: Recipe Submitted Unique Users

지표 = 분자 / 분모 × 100%
```

> **해석 주의**: 경로 A(기본 레시피 선택) 사용자는 분자에 포함되지 않습니다. 이들은 맞춤 레시피를 선택하지 않은 것이며 UX 이탈이 아닙니다. 따라서 이 지표는 "맞춤 레시피를 원하는 사용자의 성공률"에 가깝습니다.

---

### 후행 지표 — 레시피 이미지 저장률

```
분자: Recipe Exported (recipe_type="personalized") Unique Users
분모: Recipe Card Viewed (recipe_type="personalized") Unique Users

지표 = 분자 / 분모 × 100%
```

---

## 6. Mixpanel 보고서 설정 가이드

> Claude는 Mixpanel 대시보드에 접근할 수 없으므로 아래 가이드를 참고하여 직접 설정해 주세요.

**모든 보고서 공통 필터**:  
`environment = "production"` AND `is_internal = false`

---

### 보고서 01 · 주요 사용자 행동 추이 — Insights

**목적**: 일별·주별 핵심 행동량 추이 파악

1. Insights 탭 열기
2. 다음 이벤트 추가:
   - `Recipe Submitted` — Total Events
   - `Recipe Card Viewed` — Unique Users
   - `Recipe Exported` — Total Events
3. Date Range: 최근 30일
4. Breakdown by `input_type`: 이미지 vs 텍스트 비율 확인

---

### 보고서 02 · 핵심 사용자 전환율 — Funnels

**목적**: 방문부터 이미지 저장까지 전체 전환율

1. Funnels → Create Funnel
2. 단계:
   1. `Page Viewed` (filter: `page = "/"`)
   2. `Recipe Submitted`
   3. `Ingredient Review Viewed`
   4. `Recipe Card Viewed`
   5. `Recipe Exported`
3. Conversion window: **1시간** (레시피 선택부터 저장까지 대부분 한 세션 내)
4. Counting: Unique users
5. Performed conversion: at most once per user

---

### 보고서 03 · 맞춤 레시피 결과 도달률 — Funnels (선행 지표)

1. Funnels → Create Funnel
2. 단계:
   1. `Recipe Submitted`
   2. `Recipe Card Viewed` + Filter: `recipe_type = "personalized"`
3. Conversion window: **30분**
4. Counting: Unique users

**Breakdown by `input_type`**: 이미지 입력 vs 텍스트 입력별 비교

---

### 보고서 04 · 레시피 이미지 저장률 — Funnels (후행 지표)

1. Funnels → Create Funnel
2. 단계:
   1. `Recipe Card Viewed` + Filter: `recipe_type = "personalized"`
   2. `Recipe Exported` + Filter: `recipe_type = "personalized"`
3. Conversion window: **10분**
4. Counting: Unique users

**Breakdown by `export_method`**: share vs download 비율

---

### 보고서 05 · AI 분석 및 개인화 성공률 — Funnels

1. Funnels → Create Funnel
2. 단계:
   1. `Recipe Submitted`
   2. `Recipe Extracted` + Filter: `success = true`
   3. `Personalization Requested`
   4. `Recipe Personalized`
3. Conversion window: **30분**

**추가**: Insights에서 `Recipe Extracted` → Breakdown by `fail_reason` → 실패 원인별 추이

---

## 7. 데이터 신뢰도 & 주의사항

### tracking_version 기반 데이터 분리

- `tracking_version = "2"` 이전 데이터에는 `journey_id`, `entry_source`, `tracking_version`, `is_internal`이 없습니다.
- 이전 데이터와 비교 시 공통 속성(`recipe_id`, `recipe_type`, `success` 등)만 기준으로 사용하세요.
- 기존 `Recipe Exported`의 의미는 동일하게 유지됩니다. 단, `export_method: "share"` 취소(AbortError)가 더 이상 `download`로 오집계되지 않으므로 tracking_version 2부터 `download` 비율이 소폭 감소할 수 있습니다.

### journey_id 활용

- `journey_id`는 `Recipe Submitted`에서 생성되어 `Recipe Exported`까지 동일한 값으로 유지됩니다.
- 동일 `journey_id`의 이벤트들은 하나의 연속된 분석 세션입니다.
- `recipe_id` vs `journey_id`: `recipe_id`는 레시피 콘텐츠의 영구 식별자, `journey_id`는 하나의 세션 식별자. 현재는 1:1 매핑.

### 익명 사용자

- 로그인 없이 익명 사용자로 운영. `distinct_id`는 localStorage 기반.
- 브라우저 초기화·기기 변경 시 새 사용자로 집계됨 → 재방문 측정이 실제보다 낮게 나올 수 있음.

### 새로고침 중복

- `Recipe Card Viewed`는 페이지 새로고침 시 재발생합니다.
- Funnel에서 `Performed conversion: at most once per user` 옵션을 선택하세요.

### 데모 레시피

- 사전 등록된 "초간단 원팬 나폴리탄" 이미지는 Gemini API를 호출하지 않습니다.
- `Recipe Extracted (source:"demo")`, `Recipe Personalized (source:"demo")`로 구분 가능합니다.

---

## 8. 이미지 저장 측정 한계 & 정의

이미지 저장 흐름은 기술적으로 여러 단계입니다:

| 단계 | 이벤트 | 측정 가능 여부 |
|---|---|---|
| ① 저장 버튼 클릭 | `Recipe Export Requested` | ✅ 측정됨 |
| ② 이미지 생성 완료 (html-to-image) | - | ❌ 별도 이벤트 없음 |
| ③ iOS 공유 시트 표시 | - | ❌ 측정 불가 |
| ④ **공유 시트에서 선택 완료** | `Recipe Exported (export_method:"share")` | ✅ 이 시점까지만 가능 |
| ⑤ iOS 사진첩 실제 저장 | - | ❌ JS 접근 불가 |
| ③ 브라우저 `<a>.click()` 실행 | `Recipe Exported (export_method:"download")` | ✅ 이 시점까지만 가능 |
| ④ 기기에 파일 저장 완료 | - | ❌ 확인 불가 |
| — | `Recipe Export Failed` | ✅ 이미지 생성 오류 측정됨 |
| — | (미측정) | 사용자 공유 취소(AbortError)는 실패 아님 — 별도 이벤트 없음 |

**결론**: `Recipe Exported`는 "이미지 저장을 최종 실행한 시점"을 기록합니다. 실제 기기 사진첩 저장 여부는 웹 보안 정책상 확인할 수 없습니다.

---

## 9. 실제 배포 후 직접 확인해야 하는 항목

| 항목 | 확인 방법 |
|---|---|
| `tracking_version: "2"`, `is_internal: false`가 모든 이벤트 속성에 포함되는지 | Mixpanel Events 탭 → 개별 이벤트 클릭 → 속성 목록 확인 |
| `journey_id`가 동일 흐름(`Recipe Submitted` → `Recipe Card Viewed` → `Recipe Exported`)에서 같은 값인지 | 실제 흐름 완주 후 Events 탭에서 각 이벤트 클릭하여 비교 |
| `entry_source: "generation"`이 `Recipe Card Viewed`에 포함되는지 | 카드 화면 진입 후 Events 탭 확인 |
| iOS에서 공유 시트 취소 시 `Recipe Exported (export_method:"download")`가 발생하지 않는지 | iOS에서 공유 시트 취소 후 Events 탭 확인 |
| `Recipe Export Failed`가 `Recipe Export Requested` 없이 발생하지 않는지 | 오류 유도 테스트 후 확인 |
| Vercel 프리뷰 환경에서 `environment: "preview"` 수신 여부 | 프리뷰 URL 접속 후 Events 탭 확인 |
| `app_version`이 현재 커밋 SHA 앞 7자리와 일치하는지 | 배포 후 Events 탭에서 개별 이벤트 속성 확인 |
| `is_internal: true` 설정 후 해당 세션 이벤트에 반영되는지 | 콘솔에서 `localStorage.setItem("bappit_internal", "true")` → 이벤트 발생 → Mixpanel 확인 |
