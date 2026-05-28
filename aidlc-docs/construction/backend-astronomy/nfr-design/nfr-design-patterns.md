# NFR Design Patterns — Unit 1 `backend-astronomy`

> NFR Requirements를 코드 패턴으로 변환. 본 unit은 stateless pure-function이라 시스템 인프라 패턴(큐/캐시/circuit breaker 등)은 N/A.
> 의미 있는 패턴은 **수치 안정성**, **단위 변환 경계**, **벡터화 친화 인터페이스**.

---

## 1. Performance Patterns

### 1.1 Inline Pure Functions (no class overhead)
- 모든 알고리즘은 자유 함수(free function). 인스턴스 메서드 호출 오버헤드 없음.
- Python의 함수 호출은 메서드보다 약간 빠르고, 무엇보다 테스트와 import가 단순.

### 1.2 Module-level Constants
- 매 호출 시 재계산되지 않도록 상수는 모듈 최상단에 선언:
  ```python
  # moon.py
  LUNAR_MONTH = 29.530588853
  KNOWN_NEW_MOON_JD = 2451550.1
  TWO_PI = 2.0 * math.pi
  ```
- `math.pi`도 캐싱해두면 attribute lookup 비용 절감 (5~10 ns).

### 1.3 Local Name Binding (Hot Loop)
대형 루프 내부에서 `math.sin`, `math.cos` 등을 반복 호출할 때, 외부 호출자(Unit 2)에서 local 변수에 바인딩하면 attribute lookup이 사라짐:
```python
# Unit 2 visibility.py에서 (Unit 1을 호출하는 코드)
from backend.astronomy.coordinates import equatorial_to_horizontal
_e2h = equatorial_to_horizontal           # local name bind
for ra, dec in stars:
    alt, az = _e2h(ra, dec, lat, lst)
```
이 패턴은 Unit 2 NFR Design에서 반복 적용됨. Unit 1은 이를 가능하게 하기 위해 함수를 **모듈 최상위**에 노출.

### 1.4 Vectorization-Friendly Signature
- 모든 함수가 **scalar in / scalar out** → Unit 2가 NumPy `np.vectorize` 또는 직접 array 산술로 감싸기 용이
- 절대 `for` 루프나 컬렉션 입력을 받지 않음 → 단일 책임 유지

### 1.5 Avoid Repeated `radians(...)` Conversion
- 외부 인터페이스가 도/시 단위인 이유로 함수 진입부에서 한 번만 `radians`를 호출하고 이후 라디안 값을 재사용. 같은 라디안 값이 여러 번 등장할 때는 변수에 저장.
- 예: `coordinates.equatorial_to_horizontal`에서 `phi = radians(lat_deg)`를 한 번만 변환하고 이후 `sin(phi)`, `cos(phi)` 두 번 사용.

---

## 2. Resilience / Numerical Stability Patterns

### 2.1 Clamp Pattern (asin/acos Domain Safety)
부동소수점 누적 오차로 `sin_alt = 1.0000000003` 같은 값이 만들어질 수 있음. `asin`은 [−1, 1] 외 값에서 `ValueError`. 따라서 명시적 clamp:
```python
def _clamp(x: float, lo: float = -1.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, x))

sin_alt = _clamp(sin_alt)
alt_rad = asin(sin_alt)
```
적용 위치: `coordinates.py`의 `sin_alt`, `sun.py`의 `sin_dec`, `twilight.py`의 `cosH`.

### 2.2 atan2 over atan (Quadrant Safety)
- `atan(y/x)`는 사분면 정보 손실. `atan2(y, x)`는 [-π, π] 전 사분면 안전 처리.
- `coordinates.py`의 방위각, `sun.py`의 적경에 모두 `atan2` 사용.
- 예외: SPEC § 4.5 박명 알고리즘은 명시적으로 `atan(0.91764 * tan(L))` 사용 후 사분면 보정 → SPEC를 그대로 따름.

### 2.3 Modulo Normalization
각도를 [0, 360) 범위로 정규화할 때 Python의 `%`는 음수에 대해서도 양수 결과를 보장 (C 언어와 다름):
```python
az_deg = degrees(az_rad)
if az_deg < 0:
    az_deg += 360.0           # SPEC § 4.3 명시
```
또는 더 일관적으로 `az_deg = az_deg % 360.0`. 본 프로젝트는 SPEC 표기 그대로 `if < 0: +=360` 사용.

### 2.4 None for Edge Cases (No Exception)
박명이 발생하지 않는 극지의 경우 `cosH` 범위 초과 → **`None` 반환** (예외 던지기 아님). 이유:
- 호출자(Unit 2)는 try/except 없이 dict 값이 None인지만 체크하면 됨
- API 응답 스키마에서 `Optional[datetime]`으로 자연스러운 표현

```python
if is_sunrise and cosH > 1: return None
if not is_sunrise and cosH < -1: return None
```

### 2.5 Half-day JD Boundary Handling
GMST 계산 시 `JD0` (해당일 0시 UTC의 JD)가 필요. JD는 정오 시작이므로 `JD0 = floor(jd - 0.5) + 0.5` 패턴이 안전. 단순 `floor(jd)`로 하면 정오 이전 시각에서 하루 오프셋 발생.

---

## 3. Time / Timezone Handling Patterns

### 3.1 UTC-First, Local Last
- 모든 천문 계산은 UTC/JD 기준
- Local 시간은 출력 직전에만 변환: `compute_twilight_times` 함수에서 `tz_offset_hours`를 받아 datetime에 부착

### 3.2 Timezone-Aware datetime Output
박명 결과는 `datetime` 객체로 반환되며 `tzinfo=timezone(timedelta(hours=tz_offset))` 명시. naive datetime 출력 금지 → 호출자(Unit 2)와 응답 직렬화에서 일관된 ISO-8601 표현 보장.

### 3.3 day_of_year via stdlib
SPEC § 4.5의 `N` (day of year)은 `date.timetuple().tm_yday`로 계산. 윤년 자동 처리.

---

## 4. Maintainability Patterns

### 4.1 단위 명시 docstring
모든 공개 함수의 docstring 첫 줄에 단위 표기:
```python
def lst_hours(jd: float, longitude_deg: float) -> float:
    """Local Sidereal Time in HOURS [0, 24).

    Args:
        jd: Julian Date.
        longitude_deg: Longitude in DEGREES (East positive).
    Returns:
        LST hours mod 24.
    """
```

### 4.2 Module Layout
각 모듈은 다음 순서:
1. Module docstring (SPEC § 4.x 참조)
2. Imports (stdlib만)
3. Module-level constants
4. Private helpers (`_` prefix)
5. Public functions

### 4.3 Type Hints (Python 3.11+ syntax)
- `tuple[float, float]` — `Tuple` 임포트 불필요
- `dict[str, datetime | None]` — Optional 임포트 불필요
- Union은 `|` 사용

### 4.4 No Class
의도적으로 클래스를 만들지 않음. 클래스가 추가하는 가치(상태·캡슐화·다형성)가 본 unit에는 없으며, 함수 호출이 더 단순.

---

## 5. Security Patterns

본 unit은 외부 입력 없음 → **N/A**.
- 호출자(Unit 2)의 Pydantic이 lat/lon/datetime/bortle 검증
- Unit 1은 invalid input에 대해 NaN/None 또는 자연스러운 ValueError로 fail-fast

---

## 6. Patterns NOT Applied (의도적 제외)

| 패턴 | 적용 안 함 이유 |
|---|---|
| Caching (`functools.lru_cache`) | 모든 함수가 빠른 산술. 캐시 hit ratio가 낮아 오히려 느려짐 |
| Memoization | 동일 — 짧은 함수에는 오버헤드만 |
| Async/await | CPU-bound, blocking I/O 없음. asyncio 의미 없음 |
| Circuit breaker / retry | I/O 없음 |
| Queue / Pub-sub | in-process 호출 |
| Distributed tracing | 단일 함수 호출 |
| Connection pool | 외부 자원 없음 |
| Health check endpoint | unit-level이 아닌 Unit 2의 책임 |

---

## 7. 패턴 ↔ NFR 매핑

| NFR | 적용 패턴 |
|---|---|
| 성능 단일 별 < 5 µs | § 1.1, § 1.2, § 1.3, § 1.5 |
| 성능 8920 별 < 30 ms | § 1.4 (Unit 2가 활용) |
| 정확도 ±1° | § 2.1 (clamp), § 2.2 (atan2), § 2.3 (modulo) |
| 박명 None edge case | § 2.4 |
| Timezone 일관성 | § 3.1, § 3.2 |
| 결정성·idempotent | § 4.4 (no class state) |
| 단위 혼동 방지 | § 4.1 (docstring), § 1.5 (변환 경계) |
| 외부 의존성 0 | § 6 (no caching/async/etc) |
