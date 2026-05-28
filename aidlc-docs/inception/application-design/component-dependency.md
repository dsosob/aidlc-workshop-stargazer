# Component Dependency — StarGazer Application Design

> 컴포넌트 간 **의존 관계, 통신 패턴, 데이터 흐름**을 정의.

---

## 1. Backend Dependency Matrix

행 = 호출자, 열 = 피호출자. ✓ = 의존, · = 무관

|  | astronomy | DataLoader | VisibilityService | RecommendationService | ObservationOrchestrator | LocationProvider | ConstellationProvider | Routers | Models |
|---|---|---|---|---|---|---|---|---|---|
| **astronomy** | self | · | · | · | · | · | · | · | · |
| **DataLoader** | · | self | · | · | · | · | · | · | · |
| **VisibilityService** | ✓ | ✓ | self | · | · | · | · | · | ✓ |
| **RecommendationService** | · | · | · | self | · | · | · | · | ✓ |
| **ObservationOrchestrator** | ✓ | ✓ | ✓ | ✓ | self | · | · | · | ✓ |
| **LocationProvider** | · | · | · | · | · | self | · | · | ✓ |
| **ConstellationProvider** | · | ✓ | · | · | · | · | self | · | ✓ |
| **Routers** | · | · | · | · | ✓ | ✓ | ✓ | self | ✓ |
| **Models** | · | · | · | · | · | · | · | · | self |

### 핵심 관찰
- **`astronomy`**: 0 의존 → 가장 안쪽 레이어, 단독 단위 테스트 가능 (Unit 1 분리 정당화)
- **`DataLoader`**: 0 의존 (Pandas는 외부 라이브러리)
- **`Models`**: 0 의존 (Pydantic만)
- **`Routers`**: Models + 3 Provider/Orchestrator만 의존 → 얇은 레이어
- **순환 의존 없음** (DAG)

---

## 2. Backend Layer Diagram

```
┌─────────────────────────────────────────────────────────┐
│ Layer 4: HTTP / FastAPI Routers                         │
│   observe.py · locations.py · constellations.py         │
└──────────────────────┬──────────────────────────────────┘
                       │ depends on
                       ▼
┌─────────────────────────────────────────────────────────┐
│ Layer 3: Orchestration / Provider Services              │
│   ObservationOrchestrator                               │
│   LocationProvider · ConstellationProvider              │
└──────────┬─────────────────────┬────────────────────────┘
           │                     │
           ▼                     ▼
┌──────────────────────┐   ┌─────────────────────────────┐
│ Layer 2: Domain      │   │ Layer 2: Data               │
│ VisibilityService    │   │ DataLoader (memory)         │
│ RecommendationSvc    │   │                             │
└──────────┬───────────┘   └────────┬────────────────────┘
           │                        │
           └────────┬───────────────┘
                    ▼
┌─────────────────────────────────────────────────────────┐
│ Layer 1: Pure Computation (Unit 1)                      │
│   astronomy/julian.py · sidereal.py · coordinates.py    │
│   sun.py · twilight.py · moon.py                        │
└─────────────────────────────────────────────────────────┘
```

`Models`(Pydantic)는 모든 레이어에서 참조하는 cross-cutting 타입 정의.

---

## 3. Frontend Dependency Graph

```
┌─────────────────────────────────────────────────────┐
│ App.tsx (root, mounts useObserve)                   │
└────────────────────────┬────────────────────────────┘
                         │ renders
                         ▼
   ┌────────┬────────────┼────────────┬──────────┐
   │        │            │            │          │
   ▼        ▼            ▼            ▼          ▼
Header  Controls    SkyMap     InfoPanel   Top3Panel
   │        │            │            │          │
   │        │            │            │          │
┌──┴────────┴────────────┴────────────┴──────────┴──┐
│ Zustand Store (state.ts)                          │
│   input · lastResponse · selectedCode · error     │
└──────────────────────────────┬────────────────────┘
                               │ subscribed by
                               ▼
                       useObserve hook
                               │
                               │ calls
                               ▼
                       apiClient (fetch wrapper)
                               │
                               │ HTTP POST /api/observe
                               ▼
                       Backend FastAPI


별도 비동기 컴포넌트:
  ConstellationDetail ──reads selectedCode──▶ apiClient.getConstellation(code)
  TimeSlider          ──writes input.time──▶ Store
  Toast               ──reads errorMessage──▶ display

타입 의존: 모든 컴포넌트 → types/api.ts (SPEC § 7 미러)
```

### Frontend 의존 규칙
- 컴포넌트 → store: 직접 read/write 허용 (Zustand 정책)
- 컴포넌트 → apiClient: `useObserve`와 `ConstellationDetail`만 직접 호출. 나머지는 store만 봄
- 컴포넌트 → 컴포넌트: props 전달 또는 store 공유. 자식이 부모 상태 변경할 때는 콜백 prop

---

## 4. 통신 패턴

### 4.1 Backend ↔ Backend (in-process)
- **방식**: Python 함수 호출 (FastAPI Depends DI)
- **데이터 형식**: dataclass / Pydantic 모델 / Pandas DataFrame
- **타임아웃·재시도**: 불필요 (in-process, 동기)

### 4.2 Frontend → Backend
- **방식**: HTTP/JSON, REST
- **인코딩**: `Content-Type: application/json`
- **CORS**: 백엔드에서 `localhost:5173` 허용
- **타임아웃**: `apiClient`에서 10초 (NFR-1 여유 있게)
- **재시도**: 자동 재시도 없음 (단일 사용자, 사용자가 재시도)

### 4.3 Frontend Internal
- **방식**: Zustand subscribe / React render
- **에러 경계**: 각 컴포넌트는 store 값이 null일 때 placeholder 렌더 (initial load)

---

## 5. 데이터 흐름 시퀀스 (예: 사용자가 도시 변경)

```
[User]
  │ 클릭: Controls 도시 드롭다운 = "영월"
  ▼
[Controls.tsx]
  │ store.setLocation({lat:37.184, lon:128.462, default_bortle:3, ...})
  ▼
[Zustand Store]
  │ input 업데이트 (lat, lon, locationKey, bortle 모두)
  ▼ (subscribe trigger)
[useObserve]
  │ debounce 300ms 시작
  │ ... (300ms 경과)
  │ apiClient.observe({lat, lon, datetime_utc, bortle_class})
  ▼
[Browser fetch]
  │ POST http://localhost:8000/api/observe
  ▼ (network)
[FastAPI ObserveRouter]
  │ Pydantic ObserveRequest 검증
  ▼
[ObservationOrchestrator.observe(req)]
  │ visibility.compute(...) → 8920 별 Alt/Az → 필터 → 그룹
  │ recommendation.score_constellations(...) → 점수 → top3
  │ astronomy.compute_twilight_times(...) → 일몰/박명 4종
  │ astronomy.moon_phase(jd) → 위상
  ▼
[ObserveResponse 직렬화 → JSON]
  ▼ (network)
[Browser]
  │ apiClient.observe() resolves with ObserveResponse
  ▼
[useObserve]
  │ store.setResponse(res); store.setLoading(false)
  ▼
[Zustand Store]
  │ lastResponse 업데이트
  ▼ (subscribe trigger)
[SkyMap, InfoPanel, Top3Panel, TimeSlider]
  │ 자동 리렌더 — 새 별자리 위치, 일몰 시각, Top 3 카드 갱신
  ▼
[Browser 렌더 완료]   < 1 초 (NFR-1 맵 갱신)
```

---

## 6. 외부 자원 (Data Files)

| 파일 | 위치 | 사용 시점 | 사용 컴포넌트 |
|---|---|---|---|
| `data/stars.csv` | 워크스페이스 루트 → `backend/data/`(symlink) | 서버 시작 시 1회 | DataLoader → VisibilityService, ConstellationProvider |
| `data/constellations.json` | 동일 | 서버 시작 시 1회 | DataLoader → VisibilityService, ConstellationProvider |
| `mockup.html` | `docs/` | 시각 디자인 참조 | Frontend 컴포넌트 (개발 시 시각 비교용) |

워크스페이스 루트의 `data/`를 `backend/data/`에 symlink로 연결 (`ln -s ../../data backend/data`).

---

## 7. 패키지 / 외부 라이브러리 의존

### Backend
| 패키지 | 버전(권장) | 사용처 |
|---|---|---|
| Python | 3.11+ | 전체 |
| fastapi | ^0.115 | Routers |
| pydantic | ^2.9 | Models |
| uvicorn | ^0.32 | dev 서버 |
| pandas | ^2.2 | DataLoader, VisibilityService |
| numpy | ^2.0 | 벡터화 계산 (가능한 한) |
| pytest | ^8.3 | 테스트 |
| pytest-asyncio | ^0.24 | async router 테스트 |
| httpx | ^0.27 | FastAPI TestClient 의존 |

### Frontend
| 패키지 | 버전(권장) | 사용처 |
|---|---|---|
| Node | 20+ LTS | dev |
| react | ^18.3 | UI |
| react-dom | ^18.3 | UI |
| typescript | ^5.6 | 타입 |
| vite | ^5.4 | build/dev |
| @vitejs/plugin-react | ^4.3 | Vite React |
| tailwindcss | ^3.4 | 스타일 |
| postcss / autoprefixer | latest | Tailwind 빌드 |
| zustand | ^5.0 | 글로벌 상태 (Q-A=B) |

> 위 외 모든 외부 라이브러리(D3, Plotly, axios, AstroPy 등)는 사용 금지 (NFR-7 + Q-C/D 결정).

---

## 8. 변경 영향 범위 (Change Blast Radius)

| 변경 | 영향받는 컴포넌트 | 영향받는 스토리 |
|---|---|---|
| `astronomy/coordinates.py` 수정 | VisibilityService, Orchestrator | US-2.1, US-3.2, US-5.1 |
| `bortle_to_limiting_mag` 변경 | VisibilityService만 | US-3.1 |
| 점수 가중치 변경 | RecommendationService만 | US-4.1 |
| API 스키마 변경 | Models, Routers, FE types/api.ts, store, 모든 컴포넌트 | US-10.1 + 거의 전부 |
| Zustand store 구조 변경 | 모든 FE 컴포넌트 | FE 전체 |
| SVG 좌표 변환식 변경 | SkyMap만 | US-5.1 |
| `stars.csv` 컬럼 추가 | DataLoader, VisibilityService(새 컬럼 사용 시) | 해당 기능 스토리 |

→ **API 스키마 변경이 가장 큰 영향**. SPEC § 7을 변경하지 않고 그대로 따르면 BE/FE 결합이 한 점(types/api.ts)에 집중되어 안전.

---

## 9. 테스트 가능성 (Testability)

각 컴포넌트의 단위 테스트 분리 용이성:

| 컴포넌트 | 단위 테스트 | 통합 테스트 |
|---|---|---|
| AstronomyEngine | ⭐⭐⭐ pure functions | (orchestrator에서 묶어 검증) |
| DataLoader | ⭐⭐ 작은 fixture CSV | (orchestrator) |
| VisibilityService | ⭐⭐⭐ data + astronomy mock 가능 | ⭐⭐⭐ |
| RecommendationService | ⭐⭐⭐ 입력 dataclass만 | ⭐⭐⭐ |
| ObservationOrchestrator | ⭐⭐ 의존 4개 mock 필요 | ⭐⭐⭐ FastAPI TestClient |
| LocationProvider | ⭐⭐⭐ static | ⭐⭐⭐ |
| ConstellationProvider | ⭐⭐⭐ data fixture | ⭐⭐⭐ |
| Routers | (Pydantic 검증만) | ⭐⭐⭐ TestClient |

별 등급은 단위 테스트 작성 용이도. 핵심 컴포넌트는 모두 ⭐⭐⭐ 이상이라 NFR-8 단위 테스트 목표 달성 용이.
