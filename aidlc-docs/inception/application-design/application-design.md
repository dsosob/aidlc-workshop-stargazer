# Application Design — StarGazer (통합 사양)

> 본 문서는 `components.md`, `component-methods.md`, `services.md`, `component-dependency.md`를 묶은 **통합 설계 사양**입니다.
> SPEC § 4(알고리즘), § 7(API 스키마), § 11(제약)을 준수하며, Application Design Plan의 답변(A=B, B=B, C=A, D=A, E=B)을 반영합니다.

---

## 1. 아키텍처 개요

```
┌──────────────────────────────────────────────────────────────────┐
│                      Browser (Vite dev :5173)                    │
│                                                                  │
│   ┌──────────────────────────────────────────────────────────┐   │
│   │                       App.tsx (root)                     │   │
│   │  ┌──────────┐ ┌──────────┐ ┌──────────────────────────┐  │   │
│   │  │ Header   │ │ Controls │ │  TimeSlider              │  │   │
│   │  └──────────┘ └──────────┘ └──────────────────────────┘  │   │
│   │  ┌─────────────────────────┐ ┌─────────────────────────┐ │   │
│   │  │  SkyMap (SVG dome)      │ │  InfoPanel              │ │   │
│   │  │  - stars (size by mag)  │ │  - 일몰/박명/달 위상      │ │   │
│   │  │  - constellation lines  │ │ ─────────────────────── │ │   │
│   │  │  - N/S/E/W markers      │ │  Top3Panel              │ │   │
│   │  │  - alt 30°/60° guides   │ │  - 큰곰자리 9.2          │ │   │
│   │  └─────────────────────────┘ └─────────────────────────┘ │   │
│   │  ┌─────────────────────────────────────────────────────┐ │   │
│   │  │  ConstellationDetail (모달/시트, P3)                │ │   │
│   │  └─────────────────────────────────────────────────────┘ │   │
│   │  ┌─────────────────────────────────────────────────────┐ │   │
│   │  │  Toast (FR-9 에러 표시)                             │ │   │
│   │  └─────────────────────────────────────────────────────┘ │   │
│   └─────────────────────┬────────────────────────────────────┘   │
│                         │                                        │
│   ┌─────────────────────▼─────────────────────────────────┐      │
│   │  Zustand Store  +  useObserve hook(debounce 300ms)    │      │
│   └─────────────────────┬─────────────────────────────────┘      │
└─────────────────────────┼────────────────────────────────────────┘
                          │  HTTP/JSON (CORS allowed for :5173)
                          ▼
┌──────────────────────────────────────────────────────────────────┐
│                   FastAPI (uvicorn dev :8000)                    │
│                                                                  │
│   ┌──────────────────────────────────────────────────────┐       │
│   │  Routers                                             │       │
│   │   POST /api/observe                                  │       │
│   │   GET  /api/locations                                │       │
│   │   GET  /api/constellations/{code}                    │       │
│   └──────────────────────┬───────────────────────────────┘       │
│                          │                                       │
│   ┌──────────────────────▼───────────────────────────────┐       │
│   │  Service Layer (Q-B=B 3개 분리)                      │       │
│   │   ObservationOrchestrator                            │       │
│   │   ├─ VisibilityService                               │       │
│   │   ├─ RecommendationService                           │       │
│   │   ├─ LocationProvider                                │       │
│   │   └─ ConstellationProvider                           │       │
│   └──────────────────────┬───────────────────────────────┘       │
│                          │                                       │
│   ┌──────────────────────▼───────────────────────────────┐       │
│   │  Domain (Pure)                                       │       │
│   │   AstronomyEngine (Unit 1, SPEC § 4)                 │       │
│   │   ├─ julian/sidereal/coordinates                     │       │
│   │   └─ sun/twilight/moon                               │       │
│   └──────────────────────┬───────────────────────────────┘       │
│                          │                                       │
│   ┌──────────────────────▼───────────────────────────────┐       │
│   │  DataLoader (in-memory, Pandas DataFrame)            │       │
│   │   ↑ stars.csv (8,920 rows)                           │       │
│   │   ↑ constellations.json (88)                         │       │
│   └──────────────────────────────────────────────────────┘       │
└──────────────────────────────────────────────────────────────────┘
```

---

## 2. 설계 원칙 (Design Principles)

1. **단일 책임**: 각 컴포넌트는 하나의 명확한 책임만 가짐 (components.md 점검표)
2. **순수 함수 분리**: 천문 계산은 Unit 1로 완전 분리, I/O 없음 → 단위 테스트 용이
3. **외부 의존성 최소**: SPEC § 2 정책. 천문은 stdlib, FE는 Zustand만 추가
4. **SPEC 준수**: API 스키마, 알고리즘 공식, 디렉토리 구조 모두 SPEC 그대로
5. **단방향 데이터 흐름**: FE는 입력 → store → API → store → UI (단방향)
6. **단일 책임 서비스**: BE는 Visibility / Recommendation / Orchestrator 3개 분리 (Q-B=B)
7. **TypeScript 타입 = SPEC § 7 미러**: 클라이언트-서버 계약은 한 파일(`types/api.ts`)에 집중

---

## 3. 핵심 결정 사항 (PART 1 답변 반영)

| 결정 | 답 | 영향 |
|---|---|---|
| **상태 관리** (Q-A) | **B: Zustand** | `frontend/src/store.ts`에 단일 store. props drilling 최소화 |
| **백엔드 서비스 분리** (Q-B) | **B: 3개 분리** | VisibilityService / RecommendationService / ObservationOrchestrator |
| **SVG 렌더링** (Q-C) | **A: 순수 JSX** | 외부 차트 라이브러리 없음, SPEC 좌표식 그대로 |
| **API 클라이언트** (Q-D) | **A: fetch + 래퍼** | `frontend/src/api/client.ts` 50줄 이내 예상 |
| **TimeSlider 갱신** (Q-E) | **B: 이동 중 디바운스** | useObserve의 디바운스 정책을 모든 입력에 동일 적용 |

---

## 4. 컴포넌트 인벤토리 (요약)

자세한 정의는 [`components.md`](./components.md), 메서드는 [`component-methods.md`](./component-methods.md) 참조.

### Backend (총 9 컴포넌트)
- **Unit 1** (1개): `AstronomyEngine` (6개 모듈)
- **Unit 2 — Layer 2** (2개): `DataLoader`, Pydantic `Models`
- **Unit 2 — Layer 2 도메인** (2개): `VisibilityService`, `RecommendationService`
- **Unit 2 — Layer 3** (3개): `ObservationOrchestrator`, `LocationProvider`, `ConstellationProvider`
- **Unit 2 — Layer 4** (1개): 3개 `Routers`

### Frontend (총 13 컴포넌트, Unit 3)
- **Containers**: `App`, `Store`, `useObserve`
- **Layout**: `Header`, `Controls`, `TimeSlider`
- **Display**: `SkyMap`, `InfoPanel`, `Top3Panel`, `ConstellationDetail`, `Toast`
- **Cross-cutting**: `apiClient`, `types/api.ts`

---

## 5. 서비스 Orchestration

[`services.md`](./services.md) § 2의 7-step `/api/observe` 흐름:

```
ObserveRequest
  → VisibilityService.compute (LST → Alt/Az → filter → group)
  → RecommendationService.score + top3
  → AstronomyEngine.compute_twilight_times
  → AstronomyEngine.moon_phase
  → ObserveResponse 조립
```

**성능 예산**: 합계 ~50~100ms (NFR-1 ≤500ms 충분)

---

## 6. 의존 관계 핵심

[`component-dependency.md`](./component-dependency.md) § 2:

```
Layer 4: Routers          → Models + Layer 3
Layer 3: Orchestrator     → Layer 2 (도메인 + 데이터)
Layer 2: VisibilityService → Layer 1 (astronomy) + DataLoader
         RecommendationService (stateless)
Layer 1: astronomy/*       → 0 의존 (stdlib만)
```

순환 의존 없음 (DAG). 모든 컴포넌트의 단위 테스트 분리 가능.

---

## 7. 디렉토리 구조 (확정)

```
stargazer/
├── SPEC.md                                 # 변경 금지
├── README.md
├── data/                                   # 원본 데이터
│   ├── stars.csv
│   └── constellations.json
│
├── backend/                                # Unit 1 + Unit 2
│   ├── pyproject.toml
│   ├── main.py                             # create_app()
│   ├── astronomy/                          # Unit 1
│   │   ├── __init__.py
│   │   ├── julian.py
│   │   ├── sidereal.py
│   │   ├── coordinates.py
│   │   ├── sun.py
│   │   ├── twilight.py
│   │   └── moon.py
│   ├── routers/
│   │   ├── __init__.py
│   │   ├── observe.py
│   │   ├── locations.py
│   │   └── constellations.py
│   ├── models/
│   │   ├── __init__.py
│   │   ├── request.py
│   │   └── response.py
│   ├── services/
│   │   ├── __init__.py
│   │   ├── data_loader.py
│   │   ├── visibility.py
│   │   ├── recommendation.py
│   │   ├── observation.py
│   │   ├── locations.py
│   │   └── constellations.py
│   ├── data/                               # → ../data symlink
│   └── tests/
│       ├── test_julian.py
│       ├── test_sidereal.py
│       ├── test_coordinates.py
│       ├── test_sun.py
│       ├── test_twilight.py
│       ├── test_moon.py
│       ├── test_visibility.py
│       ├── test_recommendation.py
│       ├── test_observation.py
│       └── test_api.py                     # FastAPI TestClient (SPEC §12)
│
├── frontend/                               # Unit 3
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── store.ts                        # Zustand
│       ├── components/
│       │   ├── Header.tsx
│       │   ├── Controls.tsx
│       │   ├── SkyMap.tsx
│       │   ├── InfoPanel.tsx
│       │   ├── Top3Panel.tsx
│       │   ├── ConstellationDetail.tsx
│       │   ├── TimeSlider.tsx
│       │   └── Toast.tsx
│       ├── hooks/
│       │   └── useObserve.ts
│       ├── api/
│       │   └── client.ts
│       ├── types/
│       │   └── api.ts
│       └── styles/
│           └── index.css                   # Tailwind directives + 다크 테마
│
└── aidlc-docs/                             # 본 AI-DLC 문서
    └── ...
```

---

## 8. 디자인 검증 체크리스트

- [x] 모든 사용자 스토리(US-1.1 ~ US-INFO.1) → 1+개 컴포넌트에 매핑됨
- [x] SPEC § 7 응답 스키마 → Pydantic Models 1:1 대응 + TS types/api.ts 미러
- [x] SPEC § 4 알고리즘 6종 → AstronomyEngine 6개 모듈 1:1 대응
- [x] SPEC § FR-1 도시 8곳 → LocationProvider 정적 데이터
- [x] SPEC § 5 Bortle 매핑 → VisibilityService.bortle_to_limiting_mag
- [x] SPEC § 12 검증 시나리오 6개 → 통합 테스트(test_api.py)에서 자동화 가능
- [x] NFR-1(≤500ms) → 성능 예산 분석으로 달성 가능 확인
- [x] NFR-3(메모리 1회 로드) → DataLoader 싱글톤
- [x] NFR-4(다크 테마, 모바일 375px+) → Tailwind 설정으로 처리
- [x] NFR-7(외부 의존성 정책) → 라이브러리 목록 점검표 통과
- [x] 단일 책임 원칙 → 22개 컴포넌트 점검표 통과
- [x] 순환 의존 없음 → DAG 검증
- [x] 단위 테스트 분리 가능 → 핵심 컴포넌트 모두 ⭐⭐⭐
- [x] Q-A~Q-E 답변 반영 (Zustand, 3-service, JSX SVG, fetch, sliding debounce)

---

## 9. 다음 단계 (Units Generation)

본 Application Design은 Units Generation 단계의 입력으로 사용됨. 다음 단계에서:
- Unit 1 `backend-astronomy` 6개 모듈 명시 + 의존 그래프 + 스토리 매핑
- Unit 2 `backend-api` 모듈 명시 + 의존 그래프
- Unit 3 `frontend-ui` 컴포넌트 명시 + 의존 그래프
- 각 Unit 별 빌드/테스트 입력·출력 명시 (Construction Phase로 넘기기 위해)
