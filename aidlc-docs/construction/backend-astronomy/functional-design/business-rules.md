# Business Rules — Unit 1 `backend-astronomy`

> 6 알고리즘의 검증 규칙·엣지 케이스·상수·정밀도 정책을 정의.

---

## 1. 상수 (Constants)

```python
# julian.py
# (별도 상수 없음 — 공식 자체에 1721013.5, 2451545.0 inline)

# sidereal.py
GMST_C0 = 6.697375
GMST_C1 = 0.065709824279
GMST_C2 = 1.0027379

# moon.py
LUNAR_MONTH = 29.530588853    # 일 (SPEC § 4.6)
KNOWN_NEW_MOON_JD = 2451550.1  # 2000-01-06 18:14 UTC (SPEC § 4.6)

# twilight.py
ZENITH_SUNSET = 90.8333        # 90°50' (대기 굴절 보정 포함)
ZENITH_CIVIL = 96.0
ZENITH_NAUTICAL = 102.0        # SPEC에서 응답에 포함하지 않지만 예비 정의
ZENITH_ASTRONOMICAL = 108.0

# coordinates.py
DEG_PER_HOUR = 15.0            # 시간각: 1 hour = 15°
```

---

## 2. 입력 검증 규칙 (호출자 책임)

Unit 1은 **순수 함수**이므로 입력 검증은 호출자(Unit 2의 Pydantic Models)에서 처리. Unit 1 내부에서는 다음만 보장:

- **위도(lat_deg)**: 함수 자체에서 검증 안 함. 극지(|lat|=90°) 시 `cos(phi)=0`으로 인한 0 division은 발생하지 않음 (atan2 사용으로 안전)
- **JD**: 음수도 허용 (이론상). 워크샵 범위 내에서는 1900~2100년 사이 JD 사용
- **datetime**: timezone-aware UTC가 권장. naive datetime은 UTC로 가정

---

## 3. 엣지 케이스 처리

### 3.1 일몰/박명 미발생 (twilight.py)

| 시나리오 | `cosH` 값 | 반환 |
|---|---|---|
| 일출 - 해가 뜨지 않음 (북극 겨울) | > 1 | `None` |
| 일몰 - 해가 지지 않음 (북극 여름) | < -1 | `None` |
| 박명 - 동일 패턴 | 동일 | `None` |

`compute_twilight_times` 반환 dict의 값이 `None`이면 Unit 2/Frontend에서 "—"로 표시.

### 3.2 부동소수점 오차 (coordinates.py, sun.py)

```python
sin_alt = clamp(sin_alt, -1.0, 1.0)   # asin domain 안전
sin_dec = clamp(sin_dec, -1.0, 1.0)
cosH    = clamp(cosH, -1.0, 1.0)      # acos domain 안전 (twilight)
```

여기서 `clamp(x, lo, hi) = max(lo, min(hi, x))`.

### 3.3 방위각 정규화 (coordinates.py)

```python
if az_deg < 0:
    az_deg += 360.0   # SPEC § 4.3 명시
```

`atan2`는 [-π, π] 범위를 반환하므로 음수 값을 [0, 360) 범위로 normalize.

### 3.4 RA quadrant 보정 (twilight.py)

`atan(0.91764 * tan(L))`는 `tan`이 ±π/2 근처에서 폭발하지만, SPEC § 4.5는 명시적으로 "RA를 L과 같은 사분면으로 조정"을 요구. 의사코드 § 5의 quadrant 보정 로직을 그대로 따른다.

### 3.5 윤년·DST

- **윤년**: `datetime`이 자동 처리 (`day_of_year`는 `date.timetuple().tm_yday`)
- **DST**: 한국은 사용 안 함 (NFR-6 tz_offset_hours=+9 고정). 다른 tz_offset 입력 시도 본 버전 범위 외 — 정수 시간 단위로만 가정

### 3.6 달의 phase 경계 (moon.py)

`age = (jd - KNOWN_NEW_MOON_JD) mod LUNAR_MONTH`에서 `mod`는 항상 양수 결과를 반환해야 함. Python의 `%`는 음수 입력에 대해서도 양수를 반환하므로 그대로 사용 가능.

---

## 4. 정밀도 / 단위 정책

| 항목 | 정책 |
|---|---|
| 외부 API의 각도 입력 | **degree**(도) |
| 외부 API의 시각 입력 | **hour**(시간, 0~24) |
| 외부 API의 시간 입력 | **datetime**(UTC) 또는 **JD** |
| 내부 삼각함수 | **radian**(라디안) |
| 변환 위치 | 함수 진입부에서 `radians(...)`, 반환 직전 `degrees(...)` |
| 부동소수점 타입 | Python `float` (IEEE 754 double, 약 15~17 유효숫자) |
| 정밀도 목표 | NFR-2: 좌표 ±1°, 박명 ±5분 — 부동소수점 오차로 인한 손실 < 1e-9° (충분) |

---

## 5. 함수 계약 (Contracts)

### 5.1 julian
- `julian_date(dt: datetime) -> float`
  - **Pre**: dt는 UTC 또는 timezone naive (UTC로 해석)
  - **Post**: float, 1700~2200 범위에서 ±1초 정확도

### 5.2 sidereal
- `gmst_hours(jd: float) -> float`
  - **Post**: ∈ [0, 24)
- `lst_hours(jd: float, longitude_deg: float) -> float`
  - **Post**: ∈ [0, 24)

### 5.3 coordinates
- `equatorial_to_horizontal(ra_h, dec_deg, lat_deg, lst_h) -> (alt_deg, az_deg)`
  - **Post**: alt ∈ [-90, 90], az ∈ [0, 360)
  - **Stellarium 비교 정확도**: ±1° (NFR-2)

### 5.4 sun
- `sun_position(jd: float) -> (ra_hours, dec_deg)`
  - **Post**: 정확도 ~1 arcminute (SPEC § 4.4 명시 범위 2000~2100)

### 5.5 twilight
- `compute_twilight_times(date_local, lat, lon, tz_offset_hours) -> dict`
  - **Pre**: lat ∈ [-90, 90], lon ∈ [-180, 180], date는 로컬 시간대 기준 날짜
  - **Post**: dict 5 키, 값은 timezone-aware datetime (tz_offset 적용) 또는 None
  - **정확도**: ±5분 (NFR-2)

### 5.6 moon
- `moon_phase(jd: float) -> dict`
  - **Post**: dict 4 키 (phase ∈ [0,1), illumination ∈ [0,1], phase_name str, emoji str)

---

## 6. 단위 테스트 정책 (NFR-8)

각 함수당 최소 3개의 테스트 케이스:
1. **Known reference value** (천문학적 사실 — J2000, 하지/동지, 보름달 등)
2. **Boundary case** (극지, 해 안 뜸, phase 경계)
3. **Round-trip / consistency** (예: J2000 정오 → JD = 2451545.0)

### 6.1 SPEC § 12 시나리오 매핑 (단위 테스트로 검증 가능 항목)

| § 12 # | Unit 1 단위 테스트 |
|---|---|
| 3 (서울 6/6 일몰 ≈ 19:48) | `test_twilight.py::test_seoul_june_sunset` |
| 4 (서울 6/6 천문 박명 종료 ≈ 21:28) | `test_twilight.py::test_astro_twilight_end` |
| 5 (보름달 illumination ≈ 100%) | `test_moon.py::test_full_moon_illumination` |

§ 12-1, § 12-2, § 12-6은 Unit 2 통합 테스트 영역.

---

## 7. 변경 영향 (Change Impact)

| 변경 | 영향받는 모듈 | 영향받는 통합 테스트 |
|---|---|---|
| `equatorial_to_horizontal` 공식 수정 | coordinates만 | Unit 2: 가시성, 추천 점수, 시각화 모두 |
| 박명 알고리즘 변경 | twilight만 | Unit 2: SunInfo 응답 |
| `KNOWN_NEW_MOON_JD` 갱신 | moon만 | MoonInfo 응답 |
| 단위 정책 변경 (deg ↔ rad) | 모든 모듈 | 전체 회귀 |

→ **API 시그니처는 절대 변경 없이** 내부 구현만 수정해야 Unit 2 영향을 최소화.
