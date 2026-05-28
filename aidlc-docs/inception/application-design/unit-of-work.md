# Unit of Work — StarGazer

> **목적**: 시스템을 3개의 단위(Unit of Work)로 분할하여 Construction Phase의 입력으로 사용.
> **배포 모델**: localhost monolith (microservice 아님, SPEC § 11)
> **Code Organization**: 단일 백엔드 패키지(`backend/`) + 단일 프론트엔드 패키지(`frontend/`), 디렉토리로 unit 경계 표현 (Q-A=A)

---

## 1. Unit 인벤토리

| # | Unit ID | Unit Name | 위치 | 사이즈 | 의존 |
|---|---|---|---|---|---|
| 1 | `U1` | `backend-astronomy` | `backend/astronomy/` | M (~6 모듈, ~500 LoC) | 0 (Python stdlib만) |
| 2 | `U2` | `backend-api` | `backend/` (astronomy 제외) | L (~10 모듈, ~700 LoC + 테스트) | U1 (import) |
| 3 | `U3` | `frontend-ui` | `frontend/` | L (~13 컴포넌트, ~1,000 LoC) | U2 (HTTP REST) |

---

## 2. Unit 1: `backend-astronomy`

### 2.1 책임 (Responsibility)
SPEC § 4의 천문 알고리즘 6종을 외부 라이브러리 없이 직접 구현. 모든 함수는 **순수 함수**(I/O 없음, 전역 상태 없음).

### 2.2 모듈 목록 (6개)

| 모듈 | 책임 | SPEC 참조 |
|---|---|---|
| `backend/astronomy/__init__.py` | public API export | — |
| `backend/astronomy/julian.py` | 줄리안 날짜, J2000 경과일 | § 4.1 |
| `backend/astronomy/sidereal.py` | GMST, LST | § 4.2 |
| `backend/astronomy/coordinates.py` | 적도→지평 변환 (Alt/Az) | § 4.3 |
| `backend/astronomy/sun.py` | 태양 적경/적위 | § 4.4 |
| `backend/astronomy/twilight.py` | 일몰/일출, 시민/항해/천문 박명 | § 4.5 |
| `backend/astronomy/moon.py` | 달 위상, illumination, 한국어 이름·이모지 | § 4.6 |

### 2.3 인터페이스 (외부 노출)
- 모두 함수 (클래스 없음)
- 시그니처는 `component-methods.md` § Backend Astronomy 참조
- 단위: 시간(hours)·각도(degrees)·일(JD) 명시적

### 2.4 데이터
- 외부 데이터 의존 없음
- 입력: float, datetime, date — 모두 호출자가 제공
- 출력: float, dict, tuple

### 2.5 테스트 전략 (NFR-8)
- 위치: `backend/tests/test_julian.py`, `test_sidereal.py`, `test_coordinates.py`, `test_sun.py`, `test_twilight.py`, `test_moon.py`
- 기준값:
  - **JD**: 2000-01-01 12:00 UT → JD = 2451545.0 (정확)
  - **LST**: 서울(127°), 2026-06-06 12:30 UT → 외부 천문 캘린더 비교 (오차 ≤ 1초각/시각)
  - **Alt/Az**: Stellarium 등의 검증값 vs ±1° (NFR-2)
  - **Sun**: 6/22 하지 → 적위 ≈ +23.44° (오차 < 0.1°)
  - **Twilight**: 서울 6/6 → 일몰 19:48 KST ±5분 (SPEC § 12-3)
  - **Moon**: JD = 2451550.1 → phase ≈ 0 (신월), illumination ≈ 0 (SPEC § 4.6 KNOWN_NEW_MOON)
- 모킹 없음 — 순수 함수이므로 입출력만 비교

### 2.6 매핑 스토리
- US-2.1 (cross-cutting, 모든 가시성·관측 정보의 토대)

### 2.7 빌드 산출물
- Python 패키지 `backend.astronomy` (별도 wheel 빌드 안 함)
- Unit 2가 `from backend.astronomy import ...`로 import

---

## 3. Unit 2: `backend-api`

### 3.1 책임
1. `data/stars.csv`, `data/constellations.json`을 메모리에 로드하고 보관
2. Unit 1의 천문 함수와 데이터를 조합해 가시성·점수·태양·달을 계산
3. SPEC § 7의 REST API 3종을 FastAPI로 제공
4. CORS 등 wiring

### 3.2 모듈 목록 (10개)

| 모듈 | 책임 | 참여 스토리 |
|---|---|---|
| `backend/main.py` | `create_app()`, 의존성 주입 와이어링 | US-10.1 |
| `backend/routers/observe.py` | `POST /api/observe` | US-10.1, 다수 |
| `backend/routers/locations.py` | `GET /api/locations` | US-1.1 |
| `backend/routers/constellations.py` | `GET /api/constellations/{code}` | US-6.1 |
| `backend/models/request.py` | Pydantic `ObserveRequest` | US-10.1 |
| `backend/models/response.py` | Pydantic 응답 모델 7종 | US-10.1 |
| `backend/services/data_loader.py` | CSV/JSON → DataFrame/dict 메모리 로드 | US-3.1, US-5.1, US-6.1 |
| `backend/services/visibility.py` | Bortle 매핑, Alt/Az 계산, 가시성 필터링, 별자리 그룹핑 | US-3.1, US-3.2 |
| `backend/services/recommendation.py` | 별자리 점수, Top 3 | US-4.1 |
| `backend/services/observation.py` | `ObservationOrchestrator` — `/api/observe` 응답 조립 | US-10.1, US-INFO.1 |
| `backend/services/locations.py` | 사전 정의 도시 정적 데이터 | US-1.1 |
| `backend/services/constellations.py` | 별자리 상세(신화 + 소속별) | US-6.1 |

> 실제로는 12개 파일이지만 logical하게 묶어 10개 책임 단위로 표기.

### 3.3 인터페이스 (외부 노출)
- HTTP REST: SPEC § 7 그대로
- DI 진입점: `backend.main:app` (uvicorn 실행 대상)
- 내부: 클래스/함수 시그니처는 `component-methods.md` 참조

### 3.4 데이터
- 입력: HTTP JSON
- 메모리: stars.csv (Pandas DataFrame, ~451KB), constellations.json (dict, 88 entries)
- 출력: HTTP JSON (Pydantic 직렬화)
- 디스크 쓰기 없음

### 3.5 테스트 전략 (NFR-8)
- **단위 테스트** (`backend/tests/test_visibility.py`, `test_recommendation.py`):
  - `bortle_to_limiting_mag(7) == 4.0` 등 SPEC § 5 매핑 검증
  - 합성 fixture 별자리 데이터로 점수 공식 검증
- **통합 테스트** (`backend/tests/test_api.py` — FastAPI TestClient):
  - **SPEC § 12-1**: 서울 강남 2026-06-06 21:30 KST Bortle 7 → top3에 "UMa" 포함, 평균 고도 ≈ 60°±10°
  - **SPEC § 12-2**: 동일 위치/시간 / Bortle=1 → visible_stars 8000+; Bortle=9 → 200 이하; 단조 감소
  - **SPEC § 12-3**: 서울 6/6 → sun.sunset ≈ 19:48 KST ±5분
  - **SPEC § 12-4**: 동일 → astronomical_twilight_end ≈ 21:28 KST ±5분
  - **SPEC § 12-5**: 보름달(phase ≈ 0.5) → illumination ≈ 1.0 ±0.05
  - **SPEC § 12-6**: 동일 → constellations에 "Ori" 미포함
  - 추가: `/api/locations` 응답에 8개 도시 모두; `/api/constellations/UMa` 200 + 신화 텍스트; 잘못된 코드 → 404; 잘못된 위도(95) → 422

### 3.6 매핑 스토리
- US-1.1 (로케이션 API), US-3.1, US-3.2, US-4.1, US-6.1 (상세 API), US-10.1, US-INFO.1
- US-2.1은 import 형태로 사용 (Unit 1 책임)

### 3.7 빌드 산출물
- 단일 Python 패키지 `backend` (Unit 1과 동일 패키지)
- `backend/pyproject.toml` 1개 (Q-A=A)
- 실행: `uvicorn backend.main:app --reload --port 8000`

---

## 4. Unit 3: `frontend-ui`

### 4.1 책임
SPEC § 8의 UI/UX를 React 단일 페이지 앱으로 구현. 입력 컨트롤·돔 맵 시각화·상세 카드·시간 슬라이더·에러 토스트.

### 4.2 모듈 목록 (13개 + 설정 파일)

| 모듈 | 책임 | 참여 스토리 |
|---|---|---|
| `frontend/src/main.tsx` | React 마운트 | — |
| `frontend/src/App.tsx` | 레이아웃, useObserve 훅 마운트 | 모든 UI |
| `frontend/src/store.ts` | Zustand 글로벌 store | cross-cutting |
| `frontend/src/hooks/useObserve.ts` | 입력 변경 → 디바운스 300ms → API 호출 | US-8.1, US-9.1 |
| `frontend/src/api/client.ts` | fetch 래퍼 | US-10.1 |
| `frontend/src/types/api.ts` | SPEC § 7 응답 TS 타입 미러 | US-10.1 |
| `frontend/src/components/Header.tsx` | 헤더 (로고, 위치명, 시각) | — |
| `frontend/src/components/Controls.tsx` | 입력 (도시, 위경도, 날짜·시간, Bortle) | US-1.1~1.4 |
| `frontend/src/components/SkyMap.tsx` | 원형 돔 SVG | US-3.2, US-5.1, US-6.1 |
| `frontend/src/components/InfoPanel.tsx` | 일몰·박명·달 정보 | US-INFO.1 |
| `frontend/src/components/Top3Panel.tsx` | Top 3 별자리 카드 | US-4.1 |
| `frontend/src/components/ConstellationDetail.tsx` | 별자리 상세 (클릭) | US-6.1 |
| `frontend/src/components/TimeSlider.tsx` | 시간 슬라이더 | US-7.1 |
| `frontend/src/components/Toast.tsx` | 에러 토스트 | US-9.1 |
| `frontend/src/styles/index.css` | Tailwind directives + 다크 테마 | NFR-4 |

### 4.3 인터페이스 (외부 노출)
- HTTP 호출: Unit 2의 REST API (`/api/observe`, `/api/locations`, `/api/constellations/{code}`)
- 빌드 산출물: `frontend/dist/` (배포 안 함, dev 서버만 사용)

### 4.4 데이터
- 입력: 사용자 키보드/마우스/터치
- 메모리: Zustand store (입력 + lastResponse + selectedCode + errorMessage)
- 디스크 없음

### 4.5 테스트 전략 (Q9=B 결정)
- **자동화 테스트 제외** (NFR-8: 프론트 컴포넌트 테스트는 본 범위 밖)
- **수동 검증**: SPEC § 12 시나리오를 브라우저에서 시연으로 확인
- TypeScript 컴파일 통과 + ESLint(또는 tsc --noEmit) 통과를 빌드 게이트로 사용

### 4.6 매핑 스토리
- US-1.1, US-1.2, US-1.3, US-1.4 (입력)
- US-3.1, US-3.2 (시각적 결과 — Backend가 데이터 제공)
- US-4.1 (Top 3 패널)
- US-5.1 (돔 맵)
- US-6.1 (상세 카드)
- US-7.1 (시간 슬라이더)
- US-8.1 (자동 갱신)
- US-9.1 (에러 토스트)
- US-INFO.1 (정보 패널)

### 4.7 빌드 산출물
- `frontend/package.json` 1개
- 실행: `npm run dev` (Vite, http://localhost:5173)

---

## 5. Code Organization 전략 (Greenfield)

### 5.1 단일 모노리포 디렉토리

```
stargazer/                       (워크스페이스 루트)
├── SPEC.md                      (변경 금지)
├── data/                        (원본, 두 unit이 공유)
├── backend/                     (Unit 1 + Unit 2 단일 패키지)
│   ├── pyproject.toml           ★ 1개 (Q-A=A)
│   ├── main.py
│   ├── astronomy/               ◀── Unit 1 영역
│   ├── routers/                 ◀── Unit 2 영역
│   ├── models/                  ◀── Unit 2
│   ├── services/                ◀── Unit 2
│   ├── data/                    (data/ symlink)
│   └── tests/                   (Unit 1 + Unit 2 테스트 공존)
├── frontend/                    (Unit 3)
│   ├── package.json             ★ 1개
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── src/
└── aidlc-docs/                  (본 문서)
```

### 5.2 Unit 경계 강제 방법

본 프로젝트는 monolith이므로 컴파일러가 unit 경계를 강제하지 않음. 다음 규칙으로 인적 점검:

1. **Unit 1 → Unit 2 의존 금지**: `backend/astronomy/*.py`는 `backend/services/`, `backend/routers/`, `backend/models/`를 import하지 않음 (역방향 의존 금지)
2. **Unit 2 → Unit 1 의존만 허용**: `from backend.astronomy import ...` (단방향)
3. **Unit 3 → Unit 2 의존은 HTTP만**: 코드 import 금지. SPEC § 7 스키마를 `frontend/src/types/api.ts`에 미러링하여 결합점 한정
4. **데이터 파일 공유**: `data/`는 워크스페이스 루트에 단 하나, `backend/data/`는 symlink

### 5.3 빌드 명령

| Unit | 빌드/설치 | 실행 | 테스트 |
|---|---|---|---|
| U1+U2 | `cd backend && pip install -e .[dev]` | `uvicorn backend.main:app --reload` | `cd backend && pytest` |
| U3 | `cd frontend && npm install` | `npm run dev` | (수동 시연) |

### 5.4 데이터 파일 처리

```bash
# 워크스페이스 루트에서 1회 실행 (Code Generation 단계에서 자동화)
ln -s ../../data backend/data
```

또는 Pydantic 설정으로 환경 변수에서 경로를 읽어 `data/`의 절대 경로를 가리키도록 처리.

---

## 6. Unit 검증 체크리스트

- [x] **모든 스토리가 1+개 unit에 매핑됨** (§ 7 story-map 참조)
- [x] **각 unit이 독립적으로 빌드/테스트 가능** (Unit 1은 stdlib만, Unit 2는 Unit 1만, Unit 3는 HTTP)
- [x] **순환 의존 없음** (U1 → U2 → U3 단방향 DAG)
- [x] **단일 책임 원칙** (천문 계산 / API 비즈니스 / UI 분리)
- [x] **각 unit의 테스트 전략 명시** (Unit 1·2 자동화, Unit 3 수동)
- [x] **데이터 위치 명확** (`data/` 루트, symlink로 backend 접근)
- [x] **배포 모델 일관**: 모두 monolith, localhost
