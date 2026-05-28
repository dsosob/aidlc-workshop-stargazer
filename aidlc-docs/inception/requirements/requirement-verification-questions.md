# Requirements Verification Questions — StarGazer

> 📌 SPEC.md에 이미 정의된 사항(기술 스택, 알고리즘 공식, API 응답 스키마, UI 레이아웃 등)은 별도로 묻지 않고 그대로 따릅니다.
> 아래 질문들은 **SPEC에 명시되지 않았거나 모호한 사항**과 **AI-DLC Extension opt-in**에 한정됩니다.
> 각 질문의 `[Answer]:` 태그 뒤에 **선택지의 알파벳**(A/B/C/...)을 적어주세요. 답이 마땅치 않으면 `X) Other`를 고르고 설명을 덧붙이세요.

---

## Section 1. AI-DLC Extension Opt-In

### Question 1: Security Extension
보안 확장 룰(SECURITY rules — 입력 검증, 시크릿 관리, 의존성 취약점 점검 등)을 이 프로젝트에 적용할까요?

A) Yes — 프로덕션급 앱처럼 모든 SECURITY 룰을 강제(blocking) 적용

B) No — PoC/워크샵 데모이므로 SECURITY 룰 건너뜀

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

### Question 2: Property-Based Testing Extension
Property-Based Testing(PBT, 천문 계산 함수에 무작위 입력으로 속성 검증) 확장을 적용할까요?

A) Yes — 모든 PBT 룰을 강제 적용 (천문 계산처럼 수학적 속성이 명확한 코드에 권장)

B) Partial — 순수 함수(좌표 변환, JD 계산 등)와 직렬화에만 PBT 적용

C) No — PBT 미적용 (단순 단위 테스트만 작성)

X) Other (please describe after [Answer]: tag below)

[Answer]: C

---

## Section 2. 워크샵 컨텍스트 / 스코프 확정

### Question 3: 구현 우선순위 범위
SPEC § 10에 P0~P4 우선순위가 정의되어 있습니다. 이번에 어디까지 구현할까요?

A) P0~P2까지 (좌표 변환 + Top 3 추천 + 일몰/박명 + 광공해 필터링 + 달 위상) — SPEC의 "필수+기본"

B) P0~P3까지 (위 + 별자리 상세 정보 클릭 시 표시) — 보너스 포함

C) P0~P4 전부 (위 + 시간 슬라이더로 별 움직임 애니메이션) — 확장 기능까지

D) P0~P1까지만 (좌표 변환 + Top 3 + 일몰/박명) — 미니멈

X) Other (please describe after [Answer]: tag below)

[Answer]: C

---

### Question 4: 한국어 UI 외 다국어 지원
SPEC § 11은 "언어: 한국어만"이라고 명시했지만 확인 차원에서 묻습니다.

A) 한국어만 (SPEC 그대로)

B) 한국어 + 영어 토글 추가

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 5: 위치 입력 — 사전 정의 도시 외
SPEC § FR-1은 한국 8개 도시 드롭다운 + 위도/경도 직접 입력을 정의합니다. 추가 옵션이 필요할까요?

A) SPEC 그대로 (드롭다운 8개 + 직접 입력)

B) 위 + 브라우저 Geolocation API로 "현재 위치 사용" 버튼 추가

C) 위 + 도시 검색 자동완성 추가

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

## Section 3. 비기능 / 운영

### Question 6: 데이터 로딩 전략
`stars.csv`(8,920행, 451KB)와 `constellations.json`(88개)를 어떻게 다룰까요?

A) 백엔드 시작 시 메모리에 1회 로드 후 DataFrame으로 보관 (SPEC § 11 "CSV/JSON 메모리 로드"와 부합, 빠른 응답)

B) 매 요청마다 디스크에서 읽기 (메모리 절약, 단순)

C) Pre-compute한 Parquet/pickle로 캐싱

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 7: 프론트엔드 → 백엔드 통신
요청 트리거 방식을 어떻게 가져갈까요?

A) 입력값(위치/날짜/시간/Bortle) 변경 시 디바운스(300ms) 후 자동 호출

B) 사용자가 "관측 시작" 버튼 클릭 시에만 호출

C) 디바운스 + 명시적 새로고침 버튼 모두 지원

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 8: 에러/엣지 케이스 처리
다음 상황의 UX를 어떻게 처리할까요? (가장 가까운 옵션 선택)

A) 토스트/배너로 한국어 에러 메시지 표시, 마지막 정상 응답 화면은 유지 (사용자 친화적)

B) 화면 전체에 에러 페이지 표시 후 재시도 버튼 (명시적)

C) 콘솔 로그만 남기고 빈 화면 (최소 구현)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question 9: 테스트 커버리지 기대치
백엔드 단위 테스트 범위는?

A) 천문 계산 함수(JD, LST, Alt/Az, 일몰, 달 위상)만 단위 테스트 + SPEC § 12의 6개 검증 시나리오 통합 테스트

B) 위 + API 라우터 통합 테스트(FastAPI TestClient)

C) 위 + 프론트엔드 컴포넌트 테스트(Vitest)까지

D) 빠른 데모용 — 검증 시나리오만 수동 확인

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

## Section 4. 기타

### Question 10: 보일러플레이트 / 시작점
백엔드/프론트엔드 보일러플레이트를 어떻게 시작할까요?

A) 처음부터 새로 작성 (SPEC § 2 디렉토리 구조 그대로)

B) `npm create vite@latest` + `pip` venv 표준 명령어로 스캐폴딩 후 SPEC 구조에 맞게 재구성

C) 이미 보유한 보일러플레이트가 있음 (Other에 경로 명시)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

> ✅ 모든 질문에 답하신 후 **"답변 완료"** 또는 **"done"**이라고 알려주세요.
> 답변을 바탕으로 `aidlc-docs/inception/requirements/requirements.md`를 생성합니다.
