# Tech Stack Decisions — Unit 2 `backend-api`

## 1. 채택 기술 (확정)

| 분류 | 기술 | 버전 | 근거 |
|---|---|---|---|
| 언어 | Python | 3.11+ (Unit 1과 공유) | SPEC § 2 |
| 웹 프레임워크 | **FastAPI** | ^0.115 | SPEC § 2 명시. async, OpenAPI 자동 생성, Pydantic 통합 |
| 데이터 검증 | **Pydantic v2** | ^2.9 | FastAPI 기본 통합, runtime validation |
| ASGI 서버 (dev) | **uvicorn** | ^0.32 | FastAPI 표준 |
| 데이터 처리 | **Pandas** | ^2.2 | stars.csv 로딩 + DataFrame 필터링 |
| 수치 계산 | **NumPy** | ^2.0 | 8920 별 벡터화 (Alt/Az) — NFR-1 핵심 |
| 테스트 | pytest | ^8.3 | Unit 1과 동일 |
| HTTP 테스트 | httpx | ^0.27 | FastAPI TestClient의 의존성 |

## 2. 채택 안 하는 기술

| 후보 | 채택 안 함 근거 |
|---|---|
| Flask | FastAPI가 SPEC § 2 명시 |
| Django | 과함, ORM/admin 불필요 (NFR-3 DB 없음) |
| AstroPy / Skyfield | NFR-7 외부 천문 라이브러리 금지 |
| SQLAlchemy / SQLite / Postgres | NFR-3 DB 없음 |
| Redis / Memcached | NFR-3 외부 캐시 없음 |
| Celery / RQ | 비동기 작업 불필요 |
| OAuth/JWT 라이브러리 | NFR-6 인증 없음 |
| Sentry / Datadog | 워크샵 범위 외 |
| Docker / Kubernetes | NFR-6 배포 없음, localhost only |

## 3. 의존성 선언 (`backend/pyproject.toml`)

Unit 1 시점의 pyproject.toml에 의존성 추가:

```toml
[project]
name = "stargazer-backend"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = [
    "fastapi>=0.115",
    "pydantic>=2.9",
    "uvicorn[standard]>=0.32",
    "pandas>=2.2",
    "numpy>=2.0",
]

[project.optional-dependencies]
dev = [
    "pytest>=8.0",
    "httpx>=0.27",        # FastAPI TestClient
]
```

## 4. 시작 / 빌드 / 테스트 명령

```bash
# 1회 셋업
cd backend
ln -s ../data data        # 데이터 symlink
pip install -e .[dev]

# dev 서버
uvicorn main:app --reload --port 8000

# Swagger UI: http://localhost:8000/docs

# 테스트
pytest                                # Unit 1 + Unit 2 전체
pytest tests/test_api.py -v           # Unit 2 통합 테스트
pytest -k "spec_12"                   # SPEC § 12 시나리오 추출
```

## 5. 의존성 추가의 영향

| 항목 | 영향 |
|---|---|
| 설치 시간 | 약 30초~1분 (numpy/pandas 휠 다운로드) |
| 디스크 사용 | 약 200MB (numpy 60MB + pandas 50MB + fastapi 5MB) |
| 시작 시간 | 약 1~2초 (Pandas import, CSV 로드) |
| 메모리 | stars.csv 메모리 로드 ~10MB + Python 런타임 ~50MB |

→ 워크샵 컨텍스트에서 허용 가능.

## 6. Tech Stack ↔ NFR 매핑

| NFR | 기술 |
|---|---|
| NFR-1 ≤ 500 ms | NumPy 벡터화 + FastAPI async |
| NFR-2 정확도 | Pydantic 검증 + Unit 1 알고리즘 |
| NFR-3 메모리 1회 로드 | Pandas DataFrame, app.state 보관 |
| NFR-7 의존성 정책 | 위 6개만 사용, 외부 천문 lib 없음 |
| NFR-8 테스트 | pytest + httpx (FastAPI TestClient) |
