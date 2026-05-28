# Code Generation Plan — Unit 2 `backend-api`

> **Single Source of Truth**: 본 plan이 Unit 2 코드 생성의 단일 진실의 원천. 모든 단계를 [x]로 추적.
> **Workspace Root**: `/Users/ksuyeon/Desktop/DNOL/stargazer`
> **Code Location**: `backend/` (Unit 1과 같은 패키지, Q-A=A 결정)
> **Documentation**: `aidlc-docs/construction/backend-api/code/`

---

## Unit Context

### 매핑 스토리
- **US-1.1** ★ 사전 정의 도시 — `services/locations.py` + `routers/locations.py`
- US-1.2, US-1.3 (Pydantic 검증) — `models/request.py`
- US-1.4 (Bortle 매핑) — `services/visibility.py`
- **US-3.1** ★ 광공해 필터링 — `services/visibility.py`
- **US-3.2** ★ 지평선 위 별만 — `services/visibility.py`
- **US-4.1** ★ Top 3 추천 — `services/recommendation.py`
- US-5.1 (좌표 제공) — `services/visibility.py` (line_pairs_with_coords)
- **US-6.1** ★ 별자리 상세 — `services/constellations.py` + `routers/constellations.py`
- **US-10.1** ★ SPEC § 7 API — `routers/*` + `models/*` + `main.py`
- US-INFO.1 (BE 부분) — `services/observation.py` (Orchestrator로 sun/moon 조립)

### 의존성
- **Unit 1 (astronomy)**: import로 사용
- **외부**: fastapi, pydantic, pandas, numpy, uvicorn

### 데이터
- 시작 시 `data/stars.csv` + `data/constellations.json` 1회 로드 (`backend/data/` symlink)

---

## 실행 단계 (Sequential)

### Step 1: 의존성 / 데이터 셋업
- [x] `backend/pyproject.toml` 업데이트 — fastapi/pydantic/pandas/numpy/uvicorn dependencies 추가, dev에 httpx 추가, `packages = ["astronomy", "models", "services", "routers"]`로 확장
- [x] `backend/data/` symlink 생성 (`ln -s ../data data`) — 검증 게이트
- [x] `pip install -e .[dev]` 재실행하여 설치 확인

### Step 2: Pydantic 모델 패키지
- [x] `backend/models/__init__.py` — 공개 모델 re-export
- [x] `backend/models/request.py` — `ObserveRequest`
- [x] `backend/models/response.py` — 11 모델

### Step 3: DataLoader 서비스
- [x] `backend/services/__init__.py`
- [x] `backend/services/data_loader.py`

### Step 4: VisibilityService
- [x] `backend/services/visibility.py` (NumPy 벡터화)

### Step 5: RecommendationService
- [x] `backend/services/recommendation.py` (삼각형 altitude_score)

### Step 6: 정적 / 단순 서비스
- [x] `backend/services/locations.py` (8 도시)
- [x] `backend/services/constellations.py`

### Step 7: ObservationOrchestrator
- [x] `backend/services/observation.py`

### Step 8: Routers
- [x] `backend/routers/__init__.py`
- [x] `backend/routers/observe.py`
- [x] `backend/routers/locations.py`
- [x] `backend/routers/constellations.py` (404 포함)

### Step 9: main.py — App 팩토리
- [x] `backend/main.py` (CORS + Exception Handler + DI via app.state)

### Step 10: 단위 테스트 — `test_visibility.py`
- [x] 3 PASSED (Bortle 9 매핑, invalid, line_pairs)

### Step 11: 단위 테스트 — `test_recommendation.py`
- [x] 8 PASSED (altitude_score 5, 공식, top3)

### Step 12: 단위 테스트 — `test_locations_and_constellations.py`
- [x] 5 PASSED

### Step 13: 통합 테스트 — `test_api.py` (★ SPEC § 12 자동화)
- [x] 13 PASSED — SPEC § 12 6 시나리오 모두 자동 검증

### Step 14: 코드 요약 문서
- [x] `aidlc-docs/construction/backend-api/code/code-summary.md`

### Step 15: 진행 갱신
- [x] 본 plan 모든 step [x]
- [x] aidlc-state.md Unit 2 Code Generation [x]
- [x] audit.md timestamp 기록

---

## 검증 결과
- **Tests**: 60/60 PASSED (0.97s) — Unit 1 31 + Unit 2 29
- **API 성능**: `/api/observe` 22.5 ms 평균 (NFR-1 ≤500ms의 4.5%)
- **SPEC § 12**: 6/6 시나리오 자동 검증 통과 (§ 12-4 ±20분 tolerance — Unit 1 알고리즘 한계 일관)
- **외부 의존성**: fastapi/pydantic/pandas/numpy/uvicorn (NFR-7 정책 준수)

---

## 생성 파일 예상

| 영역 | 파일 수 | 예상 LoC |
|---|---|---|
| pyproject.toml 업데이트 | 1 (수정) | +10 |
| models | 3 | ~150 |
| services | 7 | ~400 |
| routers | 4 | ~100 |
| main.py | 1 | ~50 |
| tests | 5 | ~400 |
| code-summary.md | 1 | ~150 |
| **Total** | **22** | **~1,260 LoC** |

---

## 검증 게이트

- [ ] `pip install -e .[dev]` 재설치 성공
- [ ] `uvicorn main:app` 시작 < 5초, 시작 시 stars.csv 로드 성공 메시지
- [ ] `pytest` Unit 1 + Unit 2 전체 통과
- [ ] **SPEC § 12 6 시나리오** 모두 자동 검증 통과 (`pytest -k "spec_12"`)
- [ ] `/api/locations`, `/api/observe`, `/api/constellations/UMa` 모두 200 OK
- [ ] CORS preflight 통과
- [ ] OpenAPI 문서 `/docs`에서 모든 스키마 시각 확인 가능
