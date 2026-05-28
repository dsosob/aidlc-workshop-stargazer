# Application Design Plan — StarGazer

> **목적**: SPEC § 4·§ 7과 15개 사용자 스토리를 바탕으로 컴포넌트·서비스·의존 관계를 정의.
> SPEC에 이미 정해진 사항(알고리즘 공식, API 스키마, 디렉토리 구조)은 묻지 않고 그대로 따른다.
>
> **PART 1 - Planning**: 본 plan + 임베디드 질문 → 사용자 답변
> **PART 2 - Generation**: 답변 반영 → `application-design/` 산출물 5종 생성

---

## A. 실행 체크리스트

### PART 1
- [x] Plan 문서 생성 (본 파일)
- [x] 핵심 설계 결정에 대한 임베디드 질문 작성
- [ ] 사용자 답변 수령 및 모순/모호함 검증

### PART 2 (사용자 답변 후)
- [x] `components.md` 생성 — 컴포넌트 목록·책임·인터페이스
- [x] `component-methods.md` 생성 — 메서드 시그니처(상세 비즈니스 규칙은 Functional Design에서)
- [x] `services.md` 생성 — 서비스 정의·orchestration 패턴
- [x] `component-dependency.md` 생성 — 의존 매트릭스, 통신 패턴, 데이터 흐름
- [x] `application-design.md` 생성 — 위 4개 문서 통합 사양
- [x] 설계 완정성·일관성 검증 (체크리스트 13개 모두 통과)

---

## B. 미리 도출한 컴포넌트 인벤토리

### Backend (Unit 1 + Unit 2)

| 컴포넌트 | 책임 | Unit |
|---|---|---|
| `AstronomyEngine` | JD, LST, Alt/Az 변환, 태양 좌표, 박명, 달 위상 — 순수 함수 모음 | 1 |
| `DataLoader` | `stars.csv`, `constellations.json`을 시작 시 1회 메모리 로드 (Pandas DataFrame + dict) | 2 |
| `VisibilityFilter` | Bortle → 한계 등급 매핑, 지평선 위 별만 필터링, 별자리당 가시 별 ≥2 규칙 | 2 |
| `RecommendationScorer` | 별자리별 가시도/평균 고도/별 개수 점수 합산 → Top 3 추출 | 2 |
| `ObservationOrchestrator` | 위 컴포넌트들을 조합해 `/api/observe` 응답 객체 조립 | 2 |
| `LocationProvider` | 사전 정의 도시 8곳 정적 데이터 제공 | 2 |
| `ConstellationProvider` | 별자리 코드별 상세(신화 포함) 제공 | 2 |
| `Routers` (3개) | FastAPI 엔드포인트 — `/api/observe`, `/api/locations`, `/api/constellations/{code}` | 2 |

### Frontend (Unit 3)

| 컴포넌트 | 책임 | 매핑 스토리 |
|---|---|---|
| `App` | 라우트 루트(SPA, 라우팅 없음), 전역 상태 컨테이너 | — |
| `Header` | 로고·현재 위치·현재 시각 표시 | — |
| `Controls` | 도시 드롭다운, 위경도 입력, 날짜/시간 픽커, Bortle 슬라이더 | US-1.1~US-1.4 |
| `SkyMap` | 원형 돔 SVG — 별, 별자리 선, 라벨, 방위 마커, 고도 보조선 | US-3.2, US-5.1 |
| `InfoPanel` | 일몰·시민/항해/천문 박명·최적 관측 시간·달 위상 표시 | US-INFO.1 |
| `Top3Panel` | 베스트 별자리 Top 3 카드 | US-4.1 |
| `ConstellationDetail` | 클릭한 별자리 상세 카드(이름·소속별·신화·평균 위치) | US-6.1 |
| `TimeSlider` | 일몰~다음날 일출 슬라이더 | US-7.1 |
| `Toast` | 에러 메시지 표시(자동 5초 fade) | US-9.1 |
| `useObserve` (hook) | 입력 변화 감지 → 300ms 디바운스 → `/api/observe` 호출, 마지막 응답 보관 | US-8.1, US-9.1 |
| `apiClient` | `fetch` 래퍼, 에러 처리 일원화 | US-10.1 |
| `types/api.ts` | SPEC § 7 응답 스키마의 TypeScript 타입 | US-10.1 |

---

## C. 임베디드 질문 (사용자 입력 필요)

> SPEC에 정해진 사항을 제외하고, 설계 결정에 영향을 주는 핵심 모호점만 묻습니다.
> 각 `[Answer]:` 태그 뒤에 알파벳 한 글자를 적어주세요.

### Question A: 프론트엔드 상태 관리
화면 전체에서 공유되는 상태(현재 입력값, 마지막 API 응답, 선택된 별자리 등)를 어떻게 관리할까요?

A) **React 내장만** — `App.tsx`에서 `useState/useReducer` + props/Context 조합 (권장 — 외부 의존성 최소, 워크샵 코드 분량 적음)

B) **Zustand** 라이브러리 — 가벼운 글로벌 store (별도 패키지 추가)

C) **TanStack Query** — API 응답 캐싱·재시도 자동화 (요청-응답 부분만)

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

### Question B: 백엔드 서비스 분리도
관측 응답을 만드는 서비스 구조를 어떻게 가져갈까요?

A) **단일 `ObservationService`** — 한 클래스/모듈이 가시성·점수·태양·달 모두 호출해 응답 조립 (단순)

B) **3개 서비스 분리** — `VisibilityService`, `RecommendationService`, `ObservationOrchestrator`가 순서대로 호출 (테스트 용이, 단일 책임 원칙 — 권장)

C) **함수형 파이프라인** — 클래스 없이 순수 함수 체인 (`build_response = orchestrate(filter, score, ...)`)

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

### Question C: SVG 렌더링 방식
돔 맵의 SVG를 어떻게 그릴까요?

A) **순수 React JSX `<svg>`** — 외부 라이브러리 없이 직접 좌표 계산해서 `<circle>`/`<line>`/`<text>` 렌더링 (권장 — SPEC § FR-5 좌표 변환식 명시적, 의존성 없음)

B) **D3.js** — 데이터 바인딩과 스케일 활용 (학습곡선↑, 워크샵에는 과함)

C) **Plotly.js** — 차트 라이브러리 (mockup에서 언급됨, 별 산점도/선 모두 가능하지만 무거움)

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question D: API 클라이언트
백엔드 호출 방식은?

A) **브라우저 내장 `fetch`** + 얇은 래퍼 (의존성 0, 권장)

B) **axios** — 인터셉터·타임아웃 등 풍부한 기능 (별도 패키지)

C) **TanStack Query** + `fetch` — 캐싱/재시도/로딩 상태 자동화

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

### Question E: Time Slider 갱신 입자
`TimeSlider` 이동 시 백엔드 재호출 빈도는?

A) **이동 끝날 때만(release)** + 기본 디바운스 300ms — API 호출 절약, 약간의 지연

B) **이동 중 디바운스 300ms** — 부드러운 갱신, 호출 잦음

C) **이동 끝날 때만 호출, 디바운스 없음** — 가장 단순

X) Other (please describe after [Answer]: tag below)

[Answer]: B

---

> ✅ 5개 질문에 답한 뒤 **"답변 완료"** 또는 **"done"**이라고 알려주세요.
> 빠른 진행 추천 조합: **A=A, B=B, C=A, D=A, E=A** (외부 의존성 최소·테스트 분리·과한 호출 방지).

---

## D. PART 2 — 생성 산출물 미리보기 (답변 후 확정)

### `components.md` 구조
- Backend 컴포넌트 8개 + Frontend 컴포넌트 12개 각각:
  - 이름, 책임, 핵심 인터페이스(public methods/props 시그니처)
  - 참여 스토리 매핑
  - 단일 책임 원칙 준수 여부

### `component-methods.md` 구조
**Backend 핵심 메서드(타입 시그니처만, 비즈니스 규칙은 Functional Design 단계):**
- `AstronomyEngine`:
  - `julian_date(dt: datetime) -> float`
  - `lst_hours(jd: float, lon_deg: float) -> float`
  - `equatorial_to_horizontal(ra_h, dec_deg, lat_deg, lst_h) -> tuple[float, float]`
  - `sun_position(jd: float) -> tuple[float, float]`
  - `twilight_times(date, lat, lon, tz_offset) -> dict[str, datetime]`
  - `moon_phase(jd: float) -> dict`
- `DataLoader`:
  - `load_stars() -> pd.DataFrame`
  - `load_constellations() -> dict[str, dict]`
- `VisibilityFilter`:
  - `bortle_to_limiting_mag(bortle: int) -> float`
  - `filter_visible_stars(df, lat, lst, mag_limit) -> pd.DataFrame`
  - `filter_constellations(df, constellations, min_visible=2) -> list[ConstellationVisibility]`
- `RecommendationScorer`:
  - `score(constellation_visibility) -> float`
  - `top3(constellations) -> list[str]`
- `ObservationOrchestrator`:
  - `observe(req: ObserveRequest) -> ObserveResponse`

**Frontend 핵심 props:**
- `<Controls value={state} onChange={dispatch} />`
- `<SkyMap stars={...} constellations={...} highlightCode={...} onClickConstellation={...} />`
- `<TimeSlider sunset, sunrise, value, onChange />`
- ...

### `services.md` 구조
- `ObservationOrchestrator` orchestration 흐름 (순차):
  ```
  request → load data → compute LST → compute Sun & Twilight → compute Moon
         → for each star: compute Alt/Az → filter by horizon & limiting mag
         → group by constellation → filter by ≥2 visible
         → score → top 3 → assemble response
  ```
- `LocationProvider`, `ConstellationProvider`는 stateless data accessor

### `component-dependency.md` 구조
- 의존 매트릭스 (Backend × Backend, Frontend × Frontend)
- 시퀀스 다이어그램 — 사용자 입력에서 응답까지의 호출 체인
- 데이터 흐름:
  - `(Browser) Controls` → `useObserve` → `apiClient.observe()` → HTTP → `ObserveRouter` → `ObservationOrchestrator` → `[AstronomyEngine, DataLoader, VisibilityFilter, RecommendationScorer]` → JSON → `setState` → `[SkyMap, InfoPanel, Top3Panel]` 갱신

### `application-design.md`
- 위 4개 통합 + 아키텍처 다이어그램 + 디자인 원칙(단일 책임, 순수 함수 분리, 외부 의존성 최소화, SPEC 준수)
