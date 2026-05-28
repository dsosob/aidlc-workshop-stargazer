# Components — StarGazer Application Design

> 본 문서는 컴포넌트의 **이름·책임·인터페이스**만 정의합니다.
> 메서드 시그니처는 [`component-methods.md`](./component-methods.md), 서비스 흐름은 [`services.md`](./services.md), 의존 관계는 [`component-dependency.md`](./component-dependency.md) 참조.

---

## Backend Components (Unit 1 + Unit 2)

### 1. `AstronomyEngine` (Unit 1)
- **위치**: `backend/astronomy/` (6개 모듈로 분할)
- **책임**: SPEC § 4의 천문 알고리즘을 외부 의존성 없이 구현 — JD, LST, 좌표 변환, 태양, 박명, 달 위상
- **인터페이스**: 순수 함수 (no I/O, no global state)
- **참여 스토리**: US-2.1 (cross-cutting)
- **의존성**: Python stdlib(`math`, `datetime`)만

### 2. `DataLoader` (Unit 2)
- **위치**: `backend/services/data_loader.py`
- **책임**: 앱 시작 시 `stars.csv`, `constellations.json`을 1회 메모리 로드. 이후 모든 서비스가 참조하는 **싱글톤 데이터 소스**
- **인터페이스**: `get_stars() -> pd.DataFrame`, `get_constellations() -> dict[str, dict]`
- **참여 NFR**: NFR-3 (메모리 1회 로드)

### 3. `VisibilityService` (Unit 2)
- **위치**: `backend/services/visibility.py`
- **책임**: Bortle 등급 → 한계 등급 매핑. 별 데이터프레임 + 관측 시각/위치 → Alt/Az 계산 후 가시 별 필터링. 별자리당 가시 별 ≥ 2 규칙 적용
- **인터페이스**: `compute_visibility(stars, constellations, lat, lon, dt_utc, bortle) -> VisibilityResult`
- **의존성**: `AstronomyEngine`, `DataLoader`
- **참여 스토리**: US-3.1, US-3.2, US-2.1

### 4. `RecommendationService` (Unit 2)
- **위치**: `backend/services/recommendation.py`
- **책임**: `VisibilityResult`를 받아 별자리별 점수(`0.4*visibility + 0.35*altitude + 0.25*star_count`) 계산 → 내림차순 정렬 → Top 3
- **인터페이스**: `score_constellations(visibility) -> list[ScoredConstellation]`, `top3(scored) -> list[str]`
- **참여 스토리**: US-4.1

### 5. `ObservationOrchestrator` (Unit 2)
- **위치**: `backend/services/observation.py`
- **책임**: `/api/observe` 요청에 대한 종합 응답 조립.
  - VisibilityService → RecommendationService → AstronomyEngine(태양/박명/달) 순으로 호출
  - SPEC § 7 응답 스키마에 맞춰 `ObserveResponse` 객체 생성
- **인터페이스**: `observe(req: ObserveRequest) -> ObserveResponse`
- **의존성**: `VisibilityService`, `RecommendationService`, `AstronomyEngine`, `DataLoader`
- **참여 스토리**: US-10.1 (응답 스키마), 모든 API 관련 스토리

### 6. `LocationProvider` (Unit 2)
- **위치**: `backend/services/locations.py`
- **책임**: SPEC § FR-1의 사전 정의 도시 8곳을 정적 dict로 제공
- **인터페이스**: `list_locations() -> list[Location]`
- **참여 스토리**: US-1.1

### 7. `ConstellationProvider` (Unit 2)
- **위치**: `backend/services/constellations.py`
- **책임**: 별자리 코드(IAU 약어)별 상세(이름·신화·소속별) 제공
- **인터페이스**: `get_constellation(code: str) -> ConstellationDetail | None`
- **의존성**: `DataLoader` (constellations.json + stars.csv 조인)
- **참여 스토리**: US-6.1

### 8. `Routers` (Unit 2 — 3개 엔드포인트)
- **위치**: `backend/routers/observe.py`, `routers/locations.py`, `routers/constellations.py`
- **책임**: FastAPI 엔드포인트 wiring. Pydantic 모델로 요청/응답 검증. CORS 헤더 처리
- **인터페이스**:
  - `POST /api/observe` → `ObserveRouter.observe(req: ObserveRequest)`
  - `GET /api/locations` → `LocationsRouter.list()`
  - `GET /api/constellations/{code}` → `ConstellationsRouter.get(code)`
- **의존성**: `ObservationOrchestrator`, `LocationProvider`, `ConstellationProvider`
- **참여 스토리**: US-10.1

### 9. `Pydantic Models`
- **위치**: `backend/models/request.py`, `response.py`
- **책임**: SPEC § 7 스키마를 1:1 대응하는 Pydantic v2 모델 정의 — `ObserveRequest`, `ObserveResponse`, `VisibleStar`, `ConstellationVisibility`, `LinePairWithCoords`, `SunInfo`, `MoonInfo`, `Location`, `ConstellationDetail`
- **참여 NFR**: NFR-2 (입력 검증), NFR-7 (Pydantic)

---

## Frontend Components (Unit 3)

### 10. `App` (root)
- **위치**: `frontend/src/App.tsx`
- **책임**: 레이아웃 컨테이너. 헤더/컨트롤/맵/사이드패널/슬라이더/디테일/토스트 배치. Zustand store 초기화 트리거
- **참여 스토리**: 모든 UI 스토리

### 11. `Header`
- **위치**: `frontend/src/components/Header.tsx`
- **책임**: 로고 "🌟 StarGazer", 현재 위치명·날짜·시각 요약 표시
- **Props**: `{ locationName: string; dateTimeText: string }`
- **참여 스토리**: 시각적 컨텍스트 (mockup 일치)

### 12. `Controls`
- **위치**: `frontend/src/components/Controls.tsx`
- **책임**: 도시 드롭다운 + 위경도 입력 + 날짜·시간 픽커 + Bortle 슬라이더. 입력 변경 시 Zustand store 갱신
- **Props**: 없음 (store에서 직접 read/write)
- **참여 스토리**: US-1.1, US-1.2, US-1.3, US-1.4

### 13. `SkyMap`
- **위치**: `frontend/src/components/SkyMap.tsx`
- **책임**: 원형 돔 SVG 렌더링. 별 점(등급 차등 크기), 별자리 선·라벨, 방위 마커(N/S/E/W), 고도 보조선(30°/60°). 별자리 클릭 시 store에 selectedCode 설정
- **Props**: `{ data: ObserveResponse | null; highlightCode?: string }`
- **참여 스토리**: US-3.2, US-5.1, US-6.1 (클릭 트리거)

### 14. `InfoPanel`
- **위치**: `frontend/src/components/InfoPanel.tsx`
- **책임**: 일몰·시민 박명 종료·천문 박명 종료(관측 시작)·천문 박명 시작(관측 종료)·달 위상 이모지/이름/illumination % 표시
- **Props**: `{ sun: SunInfo; moon: MoonInfo }`
- **참여 스토리**: US-INFO.1

### 15. `Top3Panel`
- **위치**: `frontend/src/components/Top3Panel.tsx`
- **책임**: 베스트 별자리 Top 3 카드 (한국어 이름 + 점수). 클릭 시 store에 selectedCode 설정
- **Props**: `{ top3Codes: string[]; constellations: ConstellationVisibility[] }`
- **참여 스토리**: US-4.1

### 16. `ConstellationDetail`
- **위치**: `frontend/src/components/ConstellationDetail.tsx`
- **책임**: store의 selectedCode가 있으면 `/api/constellations/{code}` 호출 후 상세 카드 렌더 (이름·소속별 목록·평균 방위/고도·신화)
- **Props**: 없음 (store)
- **참여 스토리**: US-6.1

### 17. `TimeSlider`
- **위치**: `frontend/src/components/TimeSlider.tsx`
- **책임**: 일몰 ~ 다음날 일출 슬라이더. 이동 중 store의 시간 갱신 (디바운스는 store 측 효과로 처리). 천문 박명 종료~시작 구간 트랙 강조
- **Props**: `{ sunset: string; sunrise: string }`
- **참여 스토리**: US-7.1

### 18. `Toast`
- **위치**: `frontend/src/components/Toast.tsx`
- **책임**: store의 errorMessage가 있으면 상단 배너 표시. 5초 후 자동 dismiss + X 버튼
- **Props**: 없음 (store)
- **참여 스토리**: US-9.1

### 19. `useObserve` (custom hook)
- **위치**: `frontend/src/hooks/useObserve.ts`
- **책임**: store의 입력값(위치/날짜/시간/Bortle/슬라이더 시각) 변경을 구독하고 300ms 디바운스 후 `apiClient.observe()` 호출. 결과를 store.lastResponse에 저장. 에러는 store.errorMessage에 저장
- **참여 스토리**: US-8.1, US-9.1

### 20. `apiClient`
- **위치**: `frontend/src/api/client.ts`
- **책임**: `fetch` 얇은 래퍼. baseURL 환경 변수에서 읽기, 4xx/5xx 시 표준 Error 던짐
- **참여 스토리**: US-10.1

### 21. `Zustand Store`
- **위치**: `frontend/src/store.ts`
- **책임**: 전역 상태(input form, lastResponse, selectedCode, errorMessage) 관리. action: `setInput`, `setResponse`, `setError`, `selectConstellation`, `dismissError`
- **참여 스토리**: cross-cutting

### 22. `types/api.ts`
- **위치**: `frontend/src/types/api.ts`
- **책임**: SPEC § 7 응답 스키마에 1:1 대응하는 TypeScript 인터페이스 (ObserveRequest, ObserveResponse, VisibleStar, ConstellationVisibility, SunInfo, MoonInfo, Location, ConstellationDetail)
- **참여 스토리**: US-10.1

---

## 컴포넌트 단일 책임 점검표

| 컴포넌트 | 단일 책임 | 외부 의존성 |
|---|---|---|
| AstronomyEngine | 천문 계산만 | 없음 (stdlib) |
| DataLoader | 데이터 로드만 | Pandas |
| VisibilityService | 가시성 필터링만 | AstronomyEngine, DataLoader |
| RecommendationService | 점수·정렬만 | 없음 (입력 dict로 작동) |
| ObservationOrchestrator | 조합·응답 조립만 | 위 모든 서비스 |
| LocationProvider | 정적 도시 데이터만 | 없음 |
| ConstellationProvider | 별자리 상세만 | DataLoader |
| Routers | HTTP wiring만 | Services |
| Models | 스키마 정의만 | Pydantic |
| App | 레이아웃만 | Store, 자식 컴포넌트 |
| Controls | 입력만 | Store |
| SkyMap | SVG 렌더링만 | Props (data) |
| InfoPanel | 정보 표시만 | Props |
| Top3Panel | Top 3 카드만 | Props |
| ConstellationDetail | 상세 카드만 | Store, apiClient |
| TimeSlider | 시간 입력만 | Store |
| Toast | 에러 표시만 | Store |
| useObserve | 디바운스 + API 호출만 | Store, apiClient |
| apiClient | HTTP 래퍼만 | 없음 (fetch) |
| Store | 전역 상태만 | Zustand |
| types | 타입 정의만 | 없음 |

총 **22개 컴포넌트** (Backend 9 + Frontend 13). 모두 단일 책임 원칙(SRP) 준수.
