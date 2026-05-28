# User Stories Generation Plan — StarGazer

> **Role**: Product Owner
> **Input**: `aidlc-docs/inception/requirements/requirements.md`, `SPEC.md`
> **Output**: `aidlc-docs/inception/user-stories/personas.md`, `aidlc-docs/inception/user-stories/stories.md`

---

## A. 실행 체크리스트 (PART 2 — Generation 단계에서 사용)

- [x] Step 15. 본 plan 로드 및 다음 미완료 단계 식별
- [x] Step 16-1. `personas.md` 생성 — 3개 페르소나(일반인 / 동호인 / 여행자)
- [x] Step 16-2. `stories.md` 생성 — FR-1 ~ FR-10을 사용자 스토리로 변환
- [x] Step 16-3. 각 스토리에 페르소나 매핑 + 우선순위(P0~P4) 라벨 부여
- [x] Step 16-4. 각 스토리에 AC(Acceptance Criteria) 명시 — SPEC § 12 검증 시나리오 6개를 AC에 흡수
- [x] Step 16-5. INVEST 원칙 자가 점검표 첨부
- [x] Step 17. 본 plan 진행 상황(checkbox) 갱신 + `aidlc-state.md` 업데이트
- [x] Step 18. 모든 산출물 검증 후 완료
- [ ] Step 19. 승인 prompt 로그(audit.md)
- [ ] Step 20. 완료 메시지 표시 및 사용자 승인 대기

---

## B. 방법론 (Story Methodology)

### B.1 스토리 포맷
표준 형식:
```
As a <persona>, I want <capability>, so that <benefit>.
```
INVEST 원칙 준수 (Independent / Negotiable / Valuable / Estimable / Small / Testable).

### B.2 Acceptance Criteria 포맷
**Given-When-Then** (BDD)를 기본으로 사용. 단순 체크리스트가 자연스러운 경우(예: UI 시각 요소)는 bullet 체크리스트 허용.

```
Given <상황/전제>
When <사용자 동작/이벤트>
Then <시스템의 관측 가능한 결과>
```

### B.3 페르소나 모델
3개 페르소나 (SPEC § 1과 본 워크샵 docs/REQUIREMENTS.md에서 도출):
- **P1: 별 보는 일반인** — 천문 지식 적음, 한국어 UI, 모바일에서 주로 사용
- **P2: 천체관측 동호인** — 장비/지식 보유, 좌표 정확성·박명 시각·달 위상 중요
- **P3: 여행자/플래너** — 여행 일정 짤 때 "그날 그곳에서 잘 보일까?"가 관심

### B.4 스토리 그룹화 (선택지)
- **Option A — Feature-based**: FR-1~FR-10 단위로 스토리 묶음 (요구사항 추적성↑)
- **Option B — User Journey-based**: 한 사용자의 사용 흐름(입력 → 맵 보기 → 클릭 → 시간 슬라이더) 단위
- **Option C — Hybrid**: 상위는 Journey, 각 단계 안에서 Feature 단위로 스토리 (추천)

각각의 trade-off:
| 방식 | 장점 | 단점 |
|---|---|---|
| Feature | FR 추적성 100%, 유닛 분할 직결 | 사용자 흐름이 잘 안 보임 |
| Journey | 사용자 가치 흐름 명확 | FR 추적이 약함 |
| Hybrid | 둘 다 만족, 워크샵 교보재로 좋음 | 문서 길어짐 |

### B.5 SPEC § 12 검증 시나리오 매핑 정책
SPEC § 12의 6개 검증 시나리오는 각각 적절한 스토리의 AC 안에 **자동화된 통합 테스트 케이스**로 흡수합니다.

---

## C. 사용자 입력이 필요한 결정 (Embedded Questions)

> 아래 4개 질문에 `[Answer]:` 태그 뒤에 알파벳을 적어주세요. SPEC에 정해진 사항(페르소나 3개, FR 목록 등)은 묻지 않습니다.

### Question A: 스토리 그룹화 방식
어떤 방식으로 스토리를 묶을까요?

A) Feature-based — FR-1~FR-10 단위로 (요구사항 추적성 우선)

B) User Journey-based — 사용자 흐름 단위로 (사용자 가치 우선)

C) **Hybrid** — Journey가 상위 그룹, 그 안에 Feature-based 스토리 (워크샵 교보재로 추천)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question B: AC(Acceptance Criteria) 포맷
인수 조건을 어떤 포맷으로 작성할까요?

A) **Given-When-Then** (BDD) 통일 — 통합 테스트 자동화에 직접 매핑하기 좋음

B) 단순 bullet 체크리스트 — 가독성 우선, 가벼운 워크샵용

C) 혼합 — 행동/규칙은 Given-When-Then, UI 요소는 bullet

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

### Question C: 스토리 세분화 입도
스토리를 얼마나 잘게 쪼갤까요?

A) **세분(권장)** — FR 하나당 1~2개 스토리, 총 12~16개 스토리 (인수조건 명료, 테스트 매핑 쉬움)

B) 중간 — 기능 그룹당 1개, 총 8~10개 스토리 (속도 우선)

C) 최소 — 페르소나당 1~2개 epic-level, 총 4~6개

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question D: 페르소나별 비중
어떤 페르소나를 가장 중심에 둘까요?

A) **3개 모두 동등** — 각 스토리에 1차/2차 페르소나 매핑

B) **별 보는 일반인 1순위**, 동호인/여행자는 보조 (워크샵 데모 일반 청중 가정)

C) **천체관측 동호인 1순위** — 좌표 정확성·박명 등 정확성 강조

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

> ✅ 4개 답변을 적은 뒤 **"답변 완료"** 또는 **"done"**이라고 알려주세요.
> 답변에 따라 PART 2(생성 단계)에서 `personas.md`, `stories.md`를 생성합니다.
