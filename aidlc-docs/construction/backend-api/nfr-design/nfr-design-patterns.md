# NFR Design Patterns — Unit 2 `backend-api`

> NFR Requirements를 구체적 코드 패턴으로 매핑.

---

## 1. Performance Patterns

### 1.1 NumPy 벡터화 (가장 중요)

8920 별의 Alt/Az 계산을 Python loop가 아닌 NumPy array 연산으로 처리:

```python
# services/visibility.py — VisibilityService.compute() 내부
df = self._data.get_stars()
ra_h = df["ra"].to_numpy()           # 8920-element ndarray
dec_d = df["dec"].to_numpy()
h_deg = (lst - ra_h) * 15

phi = np.radians(latitude_deg)        # scalar
delta = np.radians(dec_d)             # ndarray
h_rad = np.radians(h_deg)             # ndarray

# Element-wise — C-level loop, GIL 풀림 가능
sin_alt = np.sin(phi)*np.sin(delta) + np.cos(phi)*np.cos(delta)*np.cos(h_rad)
sin_alt = np.clip(sin_alt, -1.0, 1.0)
alt = np.degrees(np.arcsin(sin_alt))
# ...
```

**기대 효과**: Python loop 대비 100~1000배 빠름. 8920 별 < 15ms (목표 < 30ms).

### 1.2 DataLoader 싱글톤 (NFR-3)

`main.create_app()`에서 1회만 인스턴스화. FastAPI `app.state`에 보관하여 모든 라우터에서 재사용:

```python
# main.py
app = FastAPI(...)
app.state.orchestrator = orchestrator   # 단 1개 인스턴스
app.state.locations = location_provider
app.state.constellations = constellation_provider

# routers/observe.py
def get_orchestrator(request: Request) -> ObservationOrchestrator:
    return request.app.state.orchestrator

@router.post("/api/observe", response_model=ObserveResponse)
async def observe(req: ObserveRequest,
                  orch: ObservationOrchestrator = Depends(get_orchestrator)):
    return orch.observe(req)
```

### 1.3 Read-only DataFrame 공유

`DataLoader.get_stars()`는 매 호출마다 같은 DataFrame을 반환. `VisibilityService.compute()`는 alt/az 컬럼을 추가하기 위해 `df.copy()`를 만들지만 **shallow copy + 새 컬럼 추가**만 하므로 원본은 변경되지 않음.

### 1.4 사전 계산 (DataLoader)

`total_star_count`(별자리당 전체 별 수)는 stars.csv 변경 없이 일정. `DataLoader.__init__`에서 사전 계산:

```python
class DataLoader:
    def __init__(self, ...):
        self._stars = pd.read_csv(...)
        self._constellations = ...
        # 사전 계산: 각 별자리의 전체 별 수
        self._total_count_by_con = self._stars.groupby("con").size().to_dict()

    def total_star_count(self, code: str) -> int:
        return self._total_count_by_con.get(code, 0)
```

→ `VisibilityService.compute()`의 `(df["con"] == code).sum()` 88회 반복 제거.

### 1.5 응답 직렬화 효율

Pydantic v2는 v1 대비 ~5~50배 빠름. `model_dump_json()`을 사용하지 말고 FastAPI에 `response_model`을 위임 (FastAPI가 최적 경로 사용).

### 1.6 라우터 async vs sync

CPU-bound 코드(NumPy)는 thread pool에서 더 효율적. FastAPI는 `def`(sync) 함수는 자동으로 thread pool에서 실행하므로 sync로 정의:

```python
@router.post("/api/observe", response_model=ObserveResponse)
def observe(req: ObserveRequest, ...):    # async가 아닌 def
    return orch.observe(req)
```

## 2. Resilience Patterns

### 2.1 Pydantic Validation (1선 방어)

모든 입력은 Pydantic이 검증. lat/lon/bortle 범위 체크, 타입 변환 모두 자동.

### 2.2 NaN 정규화 (DataLoader)

`stars.csv`의 빈 `proper`/`bayer`는 Pandas가 NaN으로 로드. JSON 직렬화 시 NaN은 invalid → 시작 시 `None`으로 정규화.

### 2.3 Constellation 미발견 처리

```python
# routers/constellations.py
@router.get("/api/constellations/{code}", response_model=ConstellationDetail)
def get_constellation(code: str,
                      provider: ConstellationProvider = Depends(...)):
    detail = provider.get(code)
    if detail is None:
        raise HTTPException(status_code=404,
                            detail=f"Constellation '{code}' not found")
    return detail
```

### 2.4 박명 None 통과

Unit 1의 `compute_twilight_times`는 극지에서 None을 반환. Pydantic `Optional[datetime]`이 그대로 받아 JSON `null`로 직렬화 → FE에서 "—" 표시.

### 2.5 Fail-fast 시작

`DataLoader.__init__`에서 파일이 없으면 즉시 `FileNotFoundError` → uvicorn 시작 실패. 늦은 시점에 사용자가 발견하지 않도록.

## 3. Security Patterns

### 3.1 CORS 미들웨어

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
    allow_credentials=False,
)
```

### 3.2 입력 sanitization

Pydantic이 처리. SQL injection N/A (DB 없음).

### 3.3 에러 메시지 정보 누설 방지

500 응답은 스택 트레이스 노출 금지:

```python
@app.exception_handler(Exception)
async def generic_exception_handler(request, exc):
    # logger.exception(exc)  # 서버 측 로그만
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"},
    )
```

## 4. Maintainability Patterns

### 4.1 Dependency Injection

`Depends(...)`로 서비스 주입 → 테스트 시 mock 주입 가능.

### 4.2 단일 책임 모듈

| 모듈 | 책임 |
|---|---|
| `routers/*.py` | HTTP wiring만 |
| `services/*.py` | 비즈니스 로직만 |
| `models/*.py` | 스키마 정의만 |
| `main.py` | 와이어링만 |

### 4.3 Configuration

환경 변수로 데이터 경로 주입 가능 (선택):

```python
import os
DATA_DIR = Path(os.environ.get("STARGAZER_DATA_DIR",
                                Path(__file__).parent / "data"))
```

기본값은 backend/data/ symlink. 워크샵에서는 기본값으로 충분.

## 5. Patterns NOT Applied (의도적 제외)

| 패턴 | 제외 이유 |
|---|---|
| Connection pool | DB 없음 |
| Caching layer (Redis) | NFR-3, NFR-6 |
| Circuit breaker | 외부 호출 없음 |
| Rate limiting | single user |
| Auth middleware (JWT) | NFR-6 |
| Observability stack (Prometheus, Sentry) | 워크샵 범위 외 |
| Background workers | 단순 동기 처리로 충분 |
| Database migrations | DB 없음 |

## 6. NFR ↔ 패턴 매핑 요약

| NFR 항목 | 적용 패턴 |
|---|---|
| ≤500ms /observe | § 1.1 NumPy 벡터화, § 1.4 사전계산, § 1.5 Pydantic v2, § 1.6 sync 라우터 |
| 메모리 1회 로드 | § 1.2 DataLoader 싱글톤 |
| 결정성·idempotent | § 1.3 Read-only, § 4.2 stateless |
| 입력 검증 | § 2.1 Pydantic |
| 박명 None | § 2.4 Optional |
| Fail-fast | § 2.5 |
| CORS | § 3.1 |
| 정보 누설 방지 | § 3.3 |
| 테스트 가능성 | § 4.1 DI |
