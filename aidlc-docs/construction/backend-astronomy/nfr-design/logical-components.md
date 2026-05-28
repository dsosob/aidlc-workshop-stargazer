# Logical Components — Unit 1 `backend-astronomy`

> NFR Design 단계에서 추가되는 인프라/로지컬 컴포넌트(큐·캐시·circuit breaker 등)는 본 unit에 **없음**.
> 본 문서는 그 사실을 명시하고, Unit 1이 외부 인프라에 의존하지 않는다는 결정을 문서화.

---

## 1. 컴포넌트 인벤토리

### 1.1 핵심 컴포넌트 (모두 Functional Design에서 정의됨)

| 컴포넌트 | 종류 | NFR Design에서 추가? |
|---|---|---|
| `julian.py` 함수들 | Pure compute | ❌ 추가 컴포넌트 없음 |
| `sidereal.py` 함수들 | Pure compute | ❌ |
| `coordinates.py` 함수들 | Pure compute | ❌ |
| `sun.py` 함수들 | Pure compute | ❌ |
| `twilight.py` 함수들 | Pure compute | ❌ |
| `moon.py` 함수들 | Pure compute | ❌ |

### 1.2 추가하지 않는 인프라 컴포넌트

| 후보 컴포넌트 | 추가 안 함 근거 |
|---|---|
| **In-memory cache** (`functools.lru_cache`) | 함수가 짧은 산술. 캐싱이 오히려 hash 계산으로 느려짐. NumPy 벡터화로 충분 |
| **Distributed cache** (Redis, Memcached) | NFR-3, NFR-6: 외부 자원 금지 |
| **Message queue** | 동기 in-process 호출만 |
| **Circuit breaker** | I/O 없음 → 실패할 외부 호출 없음 |
| **Connection pool** | 외부 자원 없음 |
| **Background worker** | CPU-bound, 짧은 계산 |
| **Logging framework** | Unit 1은 로깅 없음 (호출자가 결과 로깅하도록 위임) |
| **Metrics/Telemetry** | unit-level metrics 불필요. Unit 2 또는 Build/Test에서 측정 |
| **Health check probe** | 함수 라이브러리에는 의미 없음 |

---

## 2. 데이터 저장소

| 종류 | 사용 여부 | 근거 |
|---|---|---|
| In-memory state (모듈 변수) | **상수만** | LUNAR_MONTH 등 상수만 모듈 최상단. 가변 전역 상태 없음 |
| File I/O | ❌ | 데이터 파일 읽기는 Unit 2의 DataLoader 책임 |
| Database | ❌ | NFR-3 (DB 사용 안 함) |
| Disk cache | ❌ | 짧은 계산이라 디스크 캐시 무의미 |

---

## 3. 통신 / 인터페이스

| 인터페이스 | 종류 | 보안/패턴 |
|---|---|---|
| Python function call (Unit 1 → Unit 2) | In-process | 타입 hint로 계약, runtime 검증은 호출자 책임 |

외부 인터페이스 (HTTP, gRPC, message broker 등) 없음.

---

## 4. 배포 / 런타임

| 항목 | 결정 |
|---|---|
| 배포 단위 | Unit 2와 동일 패키지 (`backend/`) — Q-A=A |
| 런타임 | Unit 2의 uvicorn 프로세스 내부에서 import되어 실행 |
| 별도 process/thread | ❌ 불필요 |
| 시작 시 초기화 | ❌ 불필요 (no warm-up) |

---

## 5. 관찰성 (Observability)

| 항목 | 적용 |
|---|---|
| Logging | ❌ Unit 1 자체는 로깅 안 함 |
| Tracing | ❌ |
| Metrics | ❌ |
| 디버깅 | pytest assertion failure가 충분 |

> 향후 성능 측정이 필요하면 Unit 2의 Orchestrator에 timing decorator를 두는 방식으로 처리.

---

## 6. 결론

Unit 1은 **순수 계산 라이브러리**로서 시스템 인프라 컴포넌트가 필요 없음을 명시적으로 결정.
- 추가 의존성 없음 (Python stdlib만)
- 외부 자원 없음 (no I/O)
- 추가 패턴 없음 (캐시·큐·circuit breaker 등 모두 N/A)

이 결정은 다음 단계 **Code Generation**에서 단순한 모듈 구조로 직결됨:
- 6개 모듈, 각 < 100 LoC
- 각 모듈에 1~2개 공개 함수
- 외부 import 0건

다음 unit(`backend-api`)의 NFR Design에서는 DataLoader 싱글톤, CORS 미들웨어, Pydantic 모델 검증 등 시스템 패턴이 등장 예정.
