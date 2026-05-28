# Logical Components — Unit 2 `backend-api`

## 1. 컴포넌트 인벤토리

### 1.1 Application 컴포넌트 (Functional Design 정의됨)

| 컴포넌트 | 종류 | 위치 |
|---|---|---|
| `DataLoader` | Singleton, in-memory data | `services/data_loader.py` |
| `VisibilityService` | Stateless service | `services/visibility.py` |
| `RecommendationService` | Stateless service | `services/recommendation.py` |
| `ObservationOrchestrator` | Stateless service | `services/observation.py` |
| `LocationProvider` | Static data provider | `services/locations.py` |
| `ConstellationProvider` | Stateless service (DataLoader 의존) | `services/constellations.py` |
| 3 Routers | HTTP wiring | `routers/*.py` |
| 11 Pydantic Models | Schema | `models/*.py` |

### 1.2 NFR Design에서 추가되는 인프라 / 미들웨어

| 컴포넌트 | 종류 | 위치 |
|---|---|---|
| **CORSMiddleware** | FastAPI middleware | `main.py` (configure) |
| **Generic Exception Handler** | FastAPI exception handler | `main.py` |
| **Pydantic v2 Engine** | Built-in, FastAPI 자동 사용 | (auto) |
| **uvicorn (dev)** | ASGI server | `pyproject.toml` |
| **OpenAPI auto-doc** | FastAPI 자동 생성 | (auto, /docs, /redoc) |

## 2. 추가하지 않는 인프라

| 컴포넌트 | 제외 이유 |
|---|---|
| Redis / Memcached | NFR-3 외부 캐시 금지 |
| RDBMS / SQLAlchemy | NFR-3 DB 없음 |
| Message queue (Celery/RQ) | 비동기 작업 없음 |
| Reverse proxy (nginx) | localhost only |
| Load balancer | single instance |
| Authentication (JWT/OAuth) | NFR-6 single user |
| Rate limiter (slowapi) | single user |
| Sentry / Datadog | 워크샵 범위 외 |
| Prometheus metrics | 워크샵 범위 외 |
| Health check endpoint | 워크샵 범위 외 (Swagger UI 자체가 health proxy) |
| Background scheduler | 정적 데이터, 갱신 없음 |
| File watcher (auto-reload data) | 데이터 정적, 시작 1회 로드면 충분 |

## 3. 데이터 저장소

| 종류 | 사용 |
|---|---|
| In-memory DataFrame | ✅ DataLoader._stars (~10MB) |
| In-memory dict | ✅ DataLoader._constellations (88 entries) |
| In-memory dict (cached) | ✅ DataLoader._total_count_by_con (사전 계산, 88 entries) |
| File I/O | 시작 시 1회 (stars.csv, constellations.json) |
| Database | ❌ |
| Disk cache | ❌ |
| Distributed cache | ❌ |

## 4. 통신 / 인터페이스

| 인터페이스 | 종류 | 패턴 |
|---|---|---|
| HTTP REST (in: FE) | JSON | CORS + Pydantic 검증 |
| Python import (Unit 1) | function call | type hints + clamp 패턴 |
| File I/O | Path read | fail-fast, 시작 시 1회 |

## 5. 배포 / 런타임

| 항목 | 결정 |
|---|---|
| 실행 명령 | `uvicorn main:app --reload --port 8000` |
| 프로세스 수 | 1 (single worker, dev) |
| 메모리 | ~60MB (Python + Pandas + stars.csv) |
| 시작 시간 | ~1~2초 |
| 종료 시 정리 | unnecessary (read-only state) |
| Hot reload | uvicorn `--reload` (코드 변경 시) |
| Production WSGI | 워크샵 범위 외 (gunicorn 등) |

## 6. 관찰성

| 항목 | 결정 |
|---|---|
| Logging | uvicorn 기본 access log + Python `logging.WARNING+` |
| Tracing | 미사용 |
| Metrics | 미사용 |
| Health check | 미사용 (Swagger UI로 검증 가능) |
| Audit | 미사용 |

## 7. 결론

Unit 2의 인프라 컴포넌트는 **FastAPI 내장 기능 + CORS 미들웨어 + 예외 핸들러**로 최소화. 외부 시스템(Redis/DB/Auth/Monitoring)은 NFR-3, NFR-6 정책으로 모두 제외.

다음 단계 **Code Generation**에서 다음을 생성:
- `main.py` — `create_app()` + CORS + 예외 핸들러 + DI 와이어링
- `routers/*.py` 3개 — HTTP wiring
- `services/*.py` 6개 — 비즈니스 로직
- `models/*.py` — Pydantic 스키마
- `tests/test_*.py` — 단위 + 통합 테스트
