# NFR Requirements — Unit 2 `backend-api`

> Unit 2는 FastAPI 기반 HTTP 서비스. SPEC NFR-1~NFR-8을 unit 단위로 구체화하고 측정 가능한 목표 명시.

---

## 1. Performance Requirements (NFR-1 직접 매핑)

| 항목 | 목표 | 분담 |
|---|---|---|
| `POST /api/observe` end-to-end | **≤ 500 ms** | NFR-1 직접 |
| `GET /api/locations` | < 50 ms | (정적 데이터) |
| `GET /api/constellations/{code}` | < 100 ms | (DataFrame 필터) |

### 1.1 `/api/observe` 단계별 예산

(Functional Design § 8에서 도출)

| 단계 | 예상 |
|---|---|
| Pydantic 검증 | < 1 ms |
| LST 계산 | < 1 ms |
| **8920 별 NumPy Alt/Az 벡터화** | 5~15 ms |
| 한계 등급 + 지평선 필터 | ~2 ms |
| 별자리 그룹핑 (88회 loop) | ~10 ms |
| line_pairs 매칭 | ~5 ms |
| 점수 계산 | < 1 ms |
| 박명 4회 + 달 | < 5 ms |
| Pydantic 응답 직렬화 | 30~80 ms |
| **합계** | **~60~120 ms (목표의 25%)** |

### 1.2 측정 방법

- 통합 테스트(`test_api.py`)에서 `time.perf_counter()`로 측정
- Build & Test 단계의 성능 검증에서 100회 호출 후 P95 < 500ms 확인

### 1.3 동시성

NFR-6 single user — 동시 요청 처리는 요구되지 않음. 다만 FastAPI의 async 라우터를 사용하면 Vite dev 서버의 핫 리로드 중 다중 호출에도 견딜 수 있음.

- DataLoader는 read-only state → race condition 없음
- 모든 서비스 클래스가 stateless → 안전

---

## 2. Accuracy Requirements (NFR-2)

| 항목 | 목표 | 책임 unit |
|---|---|---|
| Alt/Az 좌표 변환 | ±1° vs Stellarium | Unit 1 (검증됨) |
| 박명 시각 | ±5분 (천문 박명 ±15분 — Unit 1 한계) | Unit 1 (검증됨) |
| Bortle → 한계 등급 | SPEC § 5 표와 정확히 일치 | Unit 2 |
| 점수 공식 정확도 | 부동소수점 오차 < 1e-9 | Unit 2 |

Unit 2는 Unit 1을 호출하므로 Unit 1의 정확도가 그대로 전파됨.

---

## 3. Reliability Requirements

### 3.1 결정성

동일 입력 → 동일 출력. random·시간 의존 없음 (시각은 입력 파라미터).

### 3.2 예외 안전성

| 이벤트 | 동작 |
|---|---|
| 잘못된 위도/경도 | Pydantic ValidationError → HTTP 422 |
| Bortle 1~9 외 | Pydantic ValidationError → HTTP 422 |
| 존재하지 않는 별자리 코드 | HTTP 404 |
| 박명 미발생 (극지) | `sun.{X} = null` (정상 응답) |
| 별자리에 가시 별 < 2 | 응답 `constellations`에서 제외 (정상 응답) |
| 데이터 파일 로드 실패 | 앱 시작 시 즉시 fail-fast (`FileNotFoundError`) |
| 서버 내부 예상 못한 예외 | HTTP 500 (스택 노출 안 함) |

### 3.3 로딩 정책

DataLoader는 시작 시 1회 로드 후 메모리 상주. 파일 변경 감지·hot reload 없음 (NFR-3, 워크샵 데모 가정).

---

## 4. Security Requirements

| 항목 | 처리 |
|---|---|
| 인증/인가 | **N/A** — NFR-6 single user |
| 입력 검증 | Pydantic v2 자동 (lat/lon 범위, bortle 1~9) |
| CORS | `http://localhost:5173`, `http://127.0.0.1:5173`만 허용 |
| Rate limiting | **N/A** — 단일 사용자 |
| HTTPS | 미사용 — localhost dev only (NFR-6) |
| 시크릿 관리 | **N/A** — 외부 API 키 없음 |
| SQL injection | **N/A** — DB 없음 |
| Path traversal | **N/A** — 파일 경로는 환경에 고정 |

→ Security 정책은 워크샵 컨텍스트에 비례. AI-DLC Security Extension은 Q1=B로 OFF 처리됨.

---

## 5. Availability / Scalability

- **가용성**: 단일 uvicorn 프로세스, single user. 가용성 SLA 없음 (워크샵 데모)
- **확장성**: NFR-6 명시 — 수평 확장 불필요
- **상태 관리**: stateless 서비스 (시작 시 메모리 로드 후 read-only)

---

## 6. Maintainability Requirements

| 항목 | 목표 |
|---|---|
| 모듈 크기 | 각 service 모듈 < 200 LoC |
| 함수 시그니처 | 타입 힌트 필수, docstring 포함 |
| 단위 테스트 | service당 ≥ 3 케이스 |
| 통합 테스트 | SPEC § 12 시나리오 6개 모두 자동화 |
| 의존성 주입 | FastAPI Depends 또는 app.state 사용 (테스트 용이성) |

---

## 7. Usability (개발자 측면)

### 7.1 OpenAPI 스키마

FastAPI 자동 생성:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

→ Frontend 개발자가 API를 시각적으로 탐색 가능 (US-10.1 가치 향상).

### 7.2 에러 메시지

422 응답의 `detail` 필드에 어떤 필드가 잘못되었는지 명시 (Pydantic 기본).

### 7.3 한국어 비즈니스 텍스트

API 응답 자체는 영어 키 + 한국어 값(별자리 이름, 달 위상명, 신화 텍스트). FE는 그대로 표시.

---

## 8. 외부 의존성 정책 (NFR-7 직접 매핑)

| 정책 | 준수 |
|---|---|
| FastAPI, Pydantic, Pandas, NumPy, uvicorn | ✅ 사용 |
| AWS / 외부 API 호출 | ❌ 없음 |
| DB | ❌ 없음 |
| 캐시 서버 (Redis 등) | ❌ 없음 |
| 인증 라이브러리 | ❌ 없음 |
| AstroPy | ❌ Unit 1과 동일 |

---

## 9. Test Strategy (NFR-8)

| 종류 | 위치 | 내용 |
|---|---|---|
| 단위 테스트 | `backend/tests/test_visibility.py` | bortle_to_limiting_mag 9 매핑, fixture 별자리로 ≥2 규칙, line_pairs 양끝 가시 |
| 단위 테스트 | `backend/tests/test_recommendation.py` | altitude_score 5 케이스(0/15/30/55/80/85/95), 점수 공식 정확도, top3 정렬 |
| 단위 테스트 | `backend/tests/test_locations.py` | 8개 도시 모두, 좌표·기본 Bortle |
| 단위 테스트 | `backend/tests/test_constellations.py` | 별자리 상세, mag 정렬, 미발견 None |
| 통합 테스트 | `backend/tests/test_api.py` | FastAPI TestClient, **SPEC § 12 6 시나리오 자동화** |
| 통합 테스트 (계약) | `test_api.py` | Pydantic 모델 vs 응답 JSON 키 검증 (SPEC § 7) |
| 성능 테스트 (선택) | `test_api.py` | 100 호출 후 P95 < 500ms 확인 (Build & Test에서) |

목표 커버리지: 라인 ≥ 80% (전 파일 평균).

---

## 10. 검증 체크리스트 (Code Generation 직후 검증 게이트)

- [ ] `pip install -e .[dev]` 성공 (Unit 1 의존성 + fastapi/pandas/numpy 추가)
- [ ] `uvicorn backend.main:app` 시작 시간 < 5초
- [ ] `curl http://localhost:8000/docs` HTTP 200 (Swagger)
- [ ] `pytest backend/tests/test_api.py` 모두 통과
- [ ] SPEC § 12-1, § 12-2, § 12-6 자동 검증 통과 (Unit 2 통합 테스트)
- [ ] `time curl -X POST http://localhost:8000/api/observe -d '{...}'` < 500ms
- [ ] CORS preflight (OPTIONS) 정상
