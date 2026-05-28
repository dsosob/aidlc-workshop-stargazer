# NFR Requirements — Unit 1 `backend-astronomy`

> 본 unit은 **순수 함수 모듈**이므로 가용성·확장성·인증 같은 시스템 NFR은 N/A.
> 핵심은 **계산 정확도**(NFR-2), **계산 성능**(NFR-1 기여분), **외부 의존성 정책**(NFR-7).

---

## 1. Performance Requirements

| 항목 | 목표 | 근거 |
|---|---|---|
| 단일 별의 Alt/Az 변환 | < **5 µs** | NFR-1(전체 ≤ 500 ms)에서 8920 별 처리 시 ≤ ~45 ms 분담 |
| 8920 별 일괄 처리 (벡터화 권장) | < **30 ms** | services/visibility.py에서 NumPy 벡터화 호출 시 |
| `compute_twilight_times` (4회 호출) | < **5 ms** | sunset/civil/astro_end/astro_start 합산 |
| `moon_phase` | < **1 µs** | 단순 산술만 |
| `julian_date`, `lst_hours` | < **1 µs** | 단순 산술만 |

### 1.1 벡터화 전략 (NFR-1 달성을 위한 구현 가이드)

순수 함수 인터페이스는 **scalar 입력 → scalar 출력**으로 정의했지만, Unit 2에서는 8920개 별을 일괄 처리해야 함. 이를 위해 다음 중 하나를 채택:

**Option A — Scalar 함수 + Python loop (단순)**
- 8920 × ~5 µs = ~45 ms (목표 30 ms 초과 가능성 있음)
- 가독성 최고, NumPy 의존 없음

**Option B — Scalar 함수 + NumPy ufunc 래퍼 in Unit 2 (권장)**
- Unit 1은 그대로 scalar 함수 유지
- Unit 2의 visibility.py에서 직접 NumPy array 계산 (Pandas DataFrame의 column 연산)
- ~5~15 ms 예상

**Option C — Unit 1에서 직접 NumPy array 입력 지원 (오버로드)**
- 함수 시그니처가 복잡해지고 순수성 훼손

→ **선택**: Option **B**. Unit 1은 깔끔한 scalar 함수만 노출, Unit 2가 NumPy로 벡터화.

---

## 2. Accuracy Requirements (NFR-2 직접 매핑)

| 항목 | 목표 | 검증 방법 |
|---|---|---|
| Alt/Az 변환 | **≤ 1°** vs Stellarium | 단위 테스트에서 known star 검증값 비교 |
| 일몰/박명 시각 | **≤ 5분** | SPEC § 12-3, § 12-4 |
| 태양 적위 (sun) | ≤ 0.1° (이상치 검증용, 응답에는 노출 안 함) | 하지/동지 비교 |
| 달 illumination | ±5% (절대오차 0.05) | SPEC § 12-5 |

### 2.1 부동소수점 정밀도

- IEEE 754 double (Python `float`) 사용
- 누적 오차로 인한 `asin` domain 폭발 방지: `clamp(sin_x, -1.0, 1.0)`
- 1700~2200년 범위에서 JD 정밀도 손실 < 1 ms (충분)

---

## 3. Reliability Requirements

| 항목 | 목표 |
|---|---|
| 함수 입력 검증 | 호출자(Unit 2) 책임. Unit 1은 invalid input에 대해 `ValueError` 또는 `nan`/`None` 반환 |
| 결정성 | **완전 결정적** — 동일 입력 → 동일 출력 (random, 시간 의존 없음) |
| Idempotency | 모든 함수가 idempotent (순수 함수) |
| Side effects | **0** (I/O, 전역 상태 변경, 예외 부작용 없음) |

---

## 4. Maintainability Requirements

| 항목 | 목표 |
|---|---|
| 모듈 크기 | 각 모듈 < 100 LoC (단순) |
| 공개 함수 시그니처 | 절대 깨지 않기 (Unit 2가 의존하므로) |
| Docstring | 모든 공개 함수에 단위 명시 (`HOURS`, `DEGREES`, `JD`) |
| Type hints | 모든 인자·반환 타입 명시 (Python 3.11+ 문법) |
| 단위 테스트 커버리지 | 각 함수 ≥ 3개 케이스 (known + boundary + consistency) |

---

## 5. Security Requirements

본 unit은 외부 입력을 받지 않고(상위 Unit이 검증), 디스크/네트워크 I/O가 없으므로 **N/A**.
- 임의 코드 실행, 직렬화 취약점, SQL injection 등 모두 해당 없음
- AI-DLC Security Extension Q1=B(OFF)와도 일관

---

## 6. Availability / Scalability

본 unit은 **process 내 함수 호출**이므로:
- 가용성: Unit 2 프로세스의 가용성과 동일 (단일 사용자 localhost)
- 확장성: 호출 빈도는 사용자 입력에 1:1 — 수평 확장 불필요 (NFR-6 single-user)

---

## 7. Usability / Accessibility

UI가 없는 unit이므로 N/A.

---

## 8. Compliance / 외부 의존성 정책 (NFR-7)

| 정책 | 준수 여부 |
|---|---|
| Python 표준 라이브러리만 사용 | ✅ `math`, `datetime`만 사용 |
| AstroPy 등 외부 천문 라이브러리 금지 | ✅ 사용 안 함 (SPEC § 2 명시) |
| AWS / 외부 API 호출 금지 | ✅ I/O 없음 |
| DB / 캐시 의존 없음 | ✅ stateless |
| AI-DLC Security/PBT 확장 | OFF (Q1=B, Q2=C) |

---

## 9. Test Strategy (NFR-8 매핑)

| 테스트 종류 | 위치 | 도구 |
|---|---|---|
| 단위 테스트 | `backend/tests/test_julian.py` (외 5개) | pytest |
| 검증값 비교 | 동일 | Stellarium / 천문 캘린더 비교값 hardcoded |
| 회귀 테스트 | 동일 | 모든 케이스 통과를 빌드 게이트로 |
| 통합 테스트 | (Unit 2 영역, `test_api.py`) | FastAPI TestClient |

목표 커버리지: 라인 ≥ 90% (모듈이 작아 자연스럽게 달성).
