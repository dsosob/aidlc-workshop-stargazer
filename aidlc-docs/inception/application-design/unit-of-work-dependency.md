# Unit of Work Dependency — StarGazer

> Unit 간 의존 관계, 빌드 순서, 인터페이스 계약을 정의.

---

## 1. Unit Dependency Matrix

행 = 의존하는 unit, 열 = 의존당하는 unit.

|  | U1 backend-astronomy | U2 backend-api | U3 frontend-ui |
|---|---|---|---|
| **U1 backend-astronomy** | self | — | — |
| **U2 backend-api** | ✓ (Python import) | self | — |
| **U3 frontend-ui** | — | ✓ (HTTP REST) | self |

- **DAG 검증**: 순환 없음 ✓
- **빌드 순서**: U1 → U2 → U3 (직렬)
- **개발 시 병렬 가능 시점**: U2의 API 계약(SPEC § 7)이 확정되면 U3는 mock으로 병렬 작업 가능

---

## 2. 의존 관계 다이어그램

```
                        ┌──────────────────────┐
                        │ Python stdlib        │
                        │  math · datetime     │
                        └──────────┬───────────┘
                                   │
                                   ▼
                ┌──────────────────────────────────┐
                │ U1: backend-astronomy            │
                │   julian · sidereal · coords     │
                │   sun · twilight · moon          │
                │   (pure functions, 0 ext deps)   │
                └──────────┬───────────────────────┘
                           │
                           │ Python import:
                           │  from backend.astronomy import ...
                           ▼
        ┌─────────────────────────────────────────────────┐
        │ U2: backend-api                                 │
        │  ┌─────────────────────────────────────────┐    │
        │  │ DataLoader (stars.csv + constellations) │    │
        │  └────────────────┬────────────────────────┘    │
        │                   │                             │
        │  ┌────────────────▼────────────────────────┐    │
        │  │ Services                                │    │
        │  │  Visibility · Recommendation            │    │
        │  │  Observation · Locations · Constellations│   │
        │  └────────────────┬────────────────────────┘    │
        │                   │                             │
        │  ┌────────────────▼────────────────────────┐    │
        │  │ Routers (FastAPI)                       │    │
        │  │  /api/observe · /locations · /constellations │
        │  └─────────────────────────────────────────┘    │
        └────────────────────┬────────────────────────────┘
                             │
                             │ HTTP/JSON (CORS allowed for :5173)
                             │ Schema: SPEC § 7
                             ▼
        ┌─────────────────────────────────────────────────┐
        │ U3: frontend-ui                                 │
        │  ┌─────────────────────────────────────────┐    │
        │  │ apiClient (fetch) ◀─types/api.ts─────┐  │    │
        │  └────────────────┬────────────────────┘  │    │
        │                   │                       │    │
        │  ┌────────────────▼─────────┐  Zustand    │    │
        │  │ useObserve (debounce 300ms)─Store─────┘    │
        │  └────────────────┬─────────┘                  │
        │                   │                            │
        │  ┌────────────────▼─────────────────────────┐  │
        │  │ Components: Controls · SkyMap · InfoPanel│  │
        │  │  Top3Panel · TimeSlider · Detail · Toast │  │
        │  └──────────────────────────────────────────┘  │
        └─────────────────────────────────────────────────┘
                             ▲
                             │
                             │ user input (browser)
```

---

## 3. 인터페이스 계약 (Inter-Unit Contracts)

### 3.1 U1 → U2 계약 (Python import)

**제공자**: `backend/astronomy/__init__.py`
**소비자**: `backend/services/visibility.py`, `backend/services/observation.py`

| 노출 함수 | 시그니처 | 비고 |
|---|---|---|
| `julian_date` | `(dt_utc: datetime) -> float` | UTC 입력 보장 (호출자 책임) |
| `days_since_j2000` | `(jd: float) -> float` | |
| `gmst_hours` | `(jd: float) -> float` | mod 24 |
| `lst_hours` | `(jd: float, longitude_deg: float) -> float` | 동경 양수 |
| `equatorial_to_horizontal` | `(ra_h, dec_deg, lat_deg, lst_h) -> tuple[float, float]` | 반환 (alt_deg, az_deg) |
| `sun_position` | `(jd: float) -> tuple[float, float]` | (ra_hours, dec_deg) |
| `compute_twilight_times` | `(date_local, lat, lon, tz_offset) -> dict[str, datetime\|None]` | dict 키 5종 |
| `moon_phase` | `(jd: float) -> dict` | dict with phase, illumination, phase_name, emoji |

**예외 정책**:
- 잘못된 입력(위도 범위 초과 등) → `ValueError` (호출자가 검증 책임)
- 극지/극일 등 박명 미발생 → `dict` 값에 `None`

**버전 관리**: monolith이므로 호환성 깨지면 양쪽 동시 수정.

---

### 3.2 U2 → U3 계약 (HTTP REST)

**제공자**: `backend/routers/*` (SPEC § 7 그대로)
**소비자**: `frontend/src/api/client.ts`

| 엔드포인트 | 메서드 | 요청 스키마 | 응답 스키마 |
|---|---|---|---|
| `/api/observe` | POST | `ObserveRequest` (lat, lon, datetime_utc ISO8601, bortle_class 1-9) | `ObserveResponse` (visible_stars, constellations, top3, sun, moon, limiting_magnitude) |
| `/api/locations` | GET | (none) | `Location[]` (key, name, lat, lon, default_bortle) |
| `/api/constellations/{code}` | GET | path: code (IAU 약어) | `ConstellationDetail` (code, name_ko/en/la, myth, stars[]) |

**상태 코드**:
- 200 OK — 정상
- 422 Unprocessable Entity — Pydantic 검증 실패 (잘못된 위도, bortle 범위 등)
- 404 Not Found — 존재하지 않는 별자리 코드
- 500 Internal Server Error — 서버 내부 에러

**CORS**:
- `Access-Control-Allow-Origin: http://localhost:5173`
- `Access-Control-Allow-Methods: GET, POST, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type`

**계약 동기화 규칙**:
- BE의 `backend/models/response.py` ↔ FE의 `frontend/src/types/api.ts` **수동 1:1 미러링**
- 변경 시 양쪽 동시 수정 (PR/commit 한 번에)
- TypeScript 타입은 SPEC § 7 JSON을 기준으로 작성

---

### 3.3 데이터 파일 공유 (data/)

**위치**: 워크스페이스 루트 `data/` (단 하나)
**접근**:
- U2 (backend): `backend/data/` symlink → `data/`
- U3 (frontend): 데이터 파일 직접 읽지 않음 (모든 데이터는 U2의 API로 받음)

**파일**:
- `data/stars.csv` (8,920 rows, 451 KB) — U2가 시작 시 1회 로드
- `data/constellations.json` (88 entries) — U2가 시작 시 1회 로드

---

## 4. 빌드 / 실행 / 테스트 의존 순서

### 4.1 신규 빌드 (Code Generation 직후)

```
1. data 디렉토리 link 생성 (워크스페이스 루트에서)
   $ ln -s ../../data backend/data

2. Unit 1 + Unit 2 (단일 패키지) 의존 설치
   $ cd backend && pip install -e .[dev]

3. Unit 1 단위 테스트 (Unit 2 사용 안 함)
   $ pytest backend/tests/test_julian.py
                  test_sidereal.py
                  test_coordinates.py
                  test_sun.py
                  test_twilight.py
                  test_moon.py

4. Unit 2 단위 + 통합 테스트 (Unit 1 import)
   $ pytest backend/tests/test_visibility.py
                  test_recommendation.py
                  test_api.py     # SPEC § 12 시나리오

5. Unit 2 dev 서버 기동
   $ uvicorn backend.main:app --reload --port 8000

6. Unit 3 의존 설치 + dev 서버 기동
   $ cd frontend && npm install && npm run dev
   # http://localhost:5173 → http://localhost:8000 호출
```

### 4.2 Construction 단계의 단위별 stage 진행 순서

Construction Phase의 Per-Unit Loop는 다음 순서로 실행:

```
[Unit 1 backend-astronomy]
  → Functional Design (천문 알고리즘 의사코드 검증)
  → NFR Requirements (정확도 ≤1°, 박명 ≤5분, ≤50ms 계산)
  → NFR Design (벡터화 전략, 부동소수점 정밀도)
  → (Infrastructure Design SKIP)
  → Code Generation (6개 모듈 + 6개 단위 테스트)

[Unit 2 backend-api]
  → Functional Design (Visibility/Recommendation/Orchestrator 흐름)
  → NFR Requirements (≤500ms, CORS, 메모리 로딩)
  → NFR Design (DataLoader 싱글톤, 응답 직렬화)
  → (Infrastructure Design SKIP)
  → Code Generation (모듈 + 통합 테스트 SPEC § 12)

[Unit 3 frontend-ui]
  → Functional Design (컴포넌트 트리, SVG 좌표 변환)
  → NFR Requirements (모바일 375px+, 접근성, 다크 테마)
  → NFR Design (Zustand 패턴, 디바운스, 토스트 라이프사이클)
  → (Infrastructure Design SKIP)
  → Code Generation (컴포넌트 + 설정 파일)

[모든 Unit 완료 후]
  → Build and Test (전체 통합 검증)
```

---

## 5. Coordination Plan

### 5.1 Update Strategy
- **Sequential** — 워크샵 컨텍스트에서 직렬 진행. Unit 1 완성 후 Unit 2, 그 후 Unit 3.
- 병렬 가능 시점: Unit 2의 SPEC § 7 응답 모델 확정 시점부터 Unit 3 mock으로 병렬 작업 가능. 하지만 워크샵에서는 직렬로 가르치는 것이 명확.

### 5.2 Critical Path
- **U1 → U2**: U1의 `equatorial_to_horizontal`, `compute_twilight_times`, `moon_phase`가 U2 응답의 핵심. 정확도 문제는 U1 단에서 해결해야 함.
- **U2 → U3**: SPEC § 7 응답 스키마. 변경 시 양쪽 동기 필요.

### 5.3 Coordination Points (모듈 간 동기 시점)

| 시점 | 동기 대상 | 검증 방법 |
|---|---|---|
| U1 단위 테스트 통과 | 별 데이터 + Stellarium 비교값 | pytest + 검증값 표 |
| U2 통합 테스트 통과 | SPEC § 12 6 시나리오 | FastAPI TestClient |
| U3 dev 서버 시작 → API 첫 호출 | 응답 JSON 구조 일치 | 브라우저 DevTools Network 탭 |
| Build and Test 단계 | 전체 시나리오 시연 | mockup.html 시각 비교 |

### 5.4 Testing Strategy
- **Per-Unit**: Unit 1은 단위 테스트 only, Unit 2는 단위 + 통합, Unit 3는 수동 시연
- **Integration**: SPEC § 12 시나리오는 Unit 2의 통합 테스트가 자동 검증. UI는 수동.
- **Checkpoint**: 각 Unit Code Generation 완료 시 해당 unit의 테스트 모두 통과해야 다음 Unit 진행.

### 5.5 Rollback Strategy
- 본 프로젝트는 배포 없음 → rollback 개념 N/A
- Git 커밋 단위로 작업: 각 Unit Code Generation 완료 시 1 커밋 권장

---

## 6. 외부 의존성 매트릭스

| Unit | 외부 의존 | 의존 종류 | 변경 영향 |
|---|---|---|---|
| U1 | Python stdlib | 표준 라이브러리 | Python 버전 (3.11+) |
| U2 | fastapi, pydantic, pandas, numpy, uvicorn | PyPI | `pip install` |
| U2 | data/stars.csv, data/constellations.json | 로컬 파일 | 파일 손상 시 시작 실패 |
| U3 | react, vite, tailwindcss, zustand | npm | `npm install` |
| U3 | U2의 HTTP API | 런타임 | U2 미가동 시 토스트 에러 (US-9.1) |

---

## 7. Build Blocker / Risk

| 시나리오 | 영향 | 대응 |
|---|---|---|
| `data/` symlink 깨짐 | U2 시작 실패 | `data/`의 절대 경로를 환경 변수로도 받을 수 있게 (Construction에서 결정) |
| Stellarium 비교값 불일치 | U1 테스트 실패 | SPEC § 4 공식 재검토, Functional Design 단계에서 의사코드 검증 |
| CORS 미설정 | U3에서 API 호출 차단 | U2 main.py에서 CORSMiddleware 설정 명시 |
| 응답 시간 > 500ms | NFR-1 위반 | 벡터화 검증, NFR Design 단계에서 측정 |
