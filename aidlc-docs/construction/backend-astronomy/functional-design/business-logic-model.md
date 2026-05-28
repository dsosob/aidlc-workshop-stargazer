# Business Logic Model — Unit 1 `backend-astronomy`

> SPEC § 4의 6 알고리즘을 Python 의사코드로 명시. 모든 함수는 **순수 함수**이며 stdlib(`math`, `datetime`)만 사용.

---

## 1. `julian.py` — 줄리안 날짜 (SPEC § 4.1)

### 함수 1: `julian_date(dt_utc: datetime) -> float`

```
INPUT: dt_utc (timezone-aware UTC datetime, 또는 naive로 UTC 가정)

# 일자 분리
Y = dt_utc.year
M = dt_utc.month
D = dt_utc.day
UT = dt_utc.hour + dt_utc.minute/60 + dt_utc.second/3600
       + dt_utc.microsecond/3.6e9              # 소수 시간 (0~24)

# SPEC § 4.1 공식
JD = 367*Y
   - floor(7 * (Y + floor((M + 9) / 12)) / 4)
   + floor(275 * M / 9)
   + D
   + 1721013.5
   + UT/24

RETURN JD
```

### 함수 2: `days_since_j2000(jd: float) -> float`

```
RETURN jd - 2451545.0
```

### 검증 기준값
| 입력 | 기대 출력 |
|---|---|
| 2000-01-01 12:00:00 UTC | JD = 2451545.0 |
| 2026-06-06 12:30:00 UTC | JD ≈ 2461198.0208 |
| 1970-01-01 00:00:00 UTC | JD = 2440587.5 |

---

## 2. `sidereal.py` — 항성시 (SPEC § 4.2)

### 함수 1: `gmst_hours(jd: float) -> float`

```
INPUT: jd (Julian Date)

# 해당일 0시 UT의 JD
JD0 = floor(jd - 0.5) + 0.5            # half-day 보정
DUT = JD0 - 2451545.0                   # J2000 경과일 (해당일 0시)
H = (jd - JD0) * 24                     # 해당 시각의 UTC 시간 (소수)

# SPEC § 4.2 공식 (USNO)
GMST = 6.697375
     + 0.065709824279 * DUT
     + 1.0027379 * H

GMST = GMST mod 24                      # 0~24 시간

RETURN GMST
```

### 함수 2: `lst_hours(jd: float, longitude_deg: float) -> float`

```
INPUT: jd, longitude_deg (동경 양수, 서울 ≈ 127)

GMST = gmst_hours(jd)
LST = (GMST + longitude_deg / 15) mod 24

RETURN LST
```

### 검증 기준값
| 입력 | 기대 출력 |
|---|---|
| 서울 longitude=127.028, 2026-06-06 12:30 UTC | LST ≈ (외부 천문 캘린더와 ±수 초각 일치) |
| longitude=0, jd=2451545.0 (J2000 정오) | GMST ≈ 18.697 시간 |

---

## 3. `coordinates.py` — 적도→지평 변환 (SPEC § 4.3)

### 함수: `equatorial_to_horizontal(ra_hours, dec_deg, lat_deg, lst_hours) -> tuple[float, float]`

```
INPUT:
  ra_hours: 별의 적경 (hours, 0~24)
  dec_deg:  별의 적위 (degrees, -90~+90)
  lat_deg:  관측 위도 (degrees, -90~+90)
  lst_hours: 항성시 (hours, 0~24)

# 시간각 (도 단위)
h_deg = (lst_hours - ra_hours) * 15

# 라디안 변환
phi = radians(lat_deg)
delta = radians(dec_deg)
H = radians(h_deg)

# 고도
sin_alt = sin(phi) * sin(delta) + cos(phi) * cos(delta) * cos(H)
sin_alt = clamp(sin_alt, -1.0, 1.0)              # 부동소수점 보정
alt_rad = asin(sin_alt)
alt_deg = degrees(alt_rad)

# 방위각 (atan2 사분면 안전)
sin_az_num = -cos(delta) * sin(H)
cos_az_num = sin(delta) * cos(phi) - cos(delta) * cos(H) * sin(phi)
az_rad = atan2(sin_az_num, cos_az_num)
az_deg = degrees(az_rad)

# 정규화: 음수 → +360
IF az_deg < 0:
    az_deg += 360.0

RETURN (alt_deg, az_deg)
```

### 정밀도 정책
- 입력은 도(deg)·시(hour), 내부 계산은 라디안
- `sin_alt` clamping은 부동소수점 누적 오차로 인한 `asin(1.000000001)` 폭발을 방지
- 출력 단위: `alt_deg` ∈ [-90, +90], `az_deg` ∈ [0, 360)

### 검증 기준값
| 입력 | 기대 출력 (Stellarium 비교 ±1°) |
|---|---|
| 천정 별 (RA=LST, Dec=lat) | alt=90°, az=임의 |
| 천저 별 (Dec=-lat, h=180°) | alt=-90° |
| 북극성(α UMi, RA=2.53h, Dec=89.26°) at 서울 | alt ≈ 37.5° (위도와 동일), az ≈ 0° (북) |

---

## 4. `sun.py` — 태양 좌표 (SPEC § 4.4)

### 함수: `sun_position(jd: float) -> tuple[float, float]`

```
INPUT: jd (Julian Date)

D = jd - 2451545.0

# 평균 근점이각·황경
g_deg = 357.529 + 0.98560028 * D
q_deg = 280.459 + 0.98564736 * D

g_rad = radians(g_deg)
# 정규화 불필요 (sin/cos는 주기적)

# 겉보기 황경
L_deg = q_deg + 1.915 * sin(g_rad) + 0.020 * sin(2 * g_rad)

# 황도 경사
e_deg = 23.439 - 0.00000036 * D

# 라디안 변환
L_rad = radians(L_deg)
e_rad = radians(e_deg)

# 적경 (atan2)
ra_rad = atan2(cos(e_rad) * sin(L_rad), cos(L_rad))
ra_deg = degrees(ra_rad) mod 360
ra_hours = ra_deg / 15

# 적위
sin_dec = sin(e_rad) * sin(L_rad)
sin_dec = clamp(sin_dec, -1.0, 1.0)
dec_deg = degrees(asin(sin_dec))

RETURN (ra_hours, dec_deg)
```

### 검증 기준값
| 입력 | 기대 출력 |
|---|---|
| 2026-06-22 0:00 UTC (북반구 하지) | dec ≈ +23.44° ±0.1° |
| 2026-12-22 0:00 UTC (북반구 동지) | dec ≈ -23.44° ±0.1° |
| 2026-03-20 0:00 UTC (춘분 근처) | dec ≈ 0° ±0.5° |

---

## 5. `twilight.py` — 일몰/박명 (SPEC § 4.5)

### 헬퍼 함수: `_compute_event(date, lat, lon, tz_offset, zenith_deg, is_sunrise) -> datetime | None`

```
INPUT:
  date: 로컬 날짜 (date)
  lat, lon: 도
  tz_offset: 시간 (예: +9)
  zenith_deg: 태양 천정거리 임계각 (90.8333 / 96 / 102 / 108)
  is_sunrise: True면 일출, False면 일몰

N = day_of_year(date)
lng_hour = lon / 15

# 근사 시간
IF is_sunrise:
    t = N + (6 - lng_hour) / 24
ELSE:
    t = N + (18 - lng_hour) / 24

# 평균 근점이각 (도)
M_deg = 0.9856 * t - 3.289

M_rad = radians(M_deg)

# 진황경 (도)
L_deg = M_deg
      + 1.916 * sin(M_rad)
      + 0.020 * sin(2 * M_rad)
      + 282.634
L_deg = L_deg mod 360
L_rad = radians(L_deg)

# 적경 (atan에 같은 사분면 보정)
RA_deg = degrees(atan(0.91764 * tan(L_rad))) mod 360

L_quadrant = floor(L_deg / 90) * 90
RA_quadrant = floor(RA_deg / 90) * 90
RA_deg = RA_deg + (L_quadrant - RA_quadrant)
RA_hours = RA_deg / 15

# 적위
sin_dec = 0.39782 * sin(L_rad)
cos_dec = cos(asin(sin_dec))

# 시간각
zenith_rad = radians(zenith_deg)
lat_rad = radians(lat)
cosH = (cos(zenith_rad) - sin_dec * sin(lat_rad)) / (cos_dec * cos(lat_rad))

IF is_sunrise:
    IF cosH > 1: RETURN None     # 해가 뜨지 않음
ELSE:
    IF cosH < -1: RETURN None    # 해가 지지 않음

H_rad = acos(clamp(cosH, -1, 1))
H_deg = degrees(H_rad)

IF is_sunrise:
    H_hours = (360 - H_deg) / 15
ELSE:
    H_hours = H_deg / 15

# 지방 평균시
T = H_hours + RA_hours - 0.06571 * t - 6.622

# UTC
UT = (T - lng_hour) mod 24

# 로컬 시간
local_T = (UT + tz_offset) mod 24

# datetime 조립 (date에 시간 부착, 음수 등 wrap-around 처리)
hour = floor(local_T)
minute = floor((local_T - hour) * 60)
second = floor(((local_T - hour) * 60 - minute) * 60)

RETURN datetime(date.year, date.month, date.day, hour, minute, second, tzinfo=timezone(timedelta(hours=tz_offset)))
```

### 메인 함수: `compute_twilight_times(date_local, lat, lon, tz_offset_hours) -> dict`

```
returns dict {
  'sunset': _compute_event(date_local, lat, lon, tz, 90.8333, is_sunrise=False),
  'sunrise': _compute_event(date_local + 1day, lat, lon, tz, 90.8333, is_sunrise=True),
  'civil_twilight_end': _compute_event(date_local, lat, lon, tz, 96, is_sunrise=False),
  'astronomical_twilight_end': _compute_event(date_local, lat, lon, tz, 108, is_sunrise=False),
  'astronomical_twilight_start': _compute_event(date_local + 1day, lat, lon, tz, 108, is_sunrise=True),
}
```

### 검증 기준값 (SPEC § 12)
| 입력 | 기대 출력 |
|---|---|
| 서울(37.498, 127.028), 2026-06-06, tz=+9 | sunset ≈ 19:48 KST ±5분 |
| 동일 | astronomical_twilight_end ≈ 21:28 KST ±5분 |
| 알래스카(70°N) 6/22 | sunrise/sunset = None (백야) |

---

## 6. `moon.py` — 달 위상 (SPEC § 4.6)

### 함수: `moon_phase(jd: float) -> dict`

```
INPUT: jd

LUNAR_MONTH = 29.530588853
KNOWN_NEW_MOON = 2451550.1   # 2000-01-06 18:14 UTC

age = (jd - KNOWN_NEW_MOON) mod LUNAR_MONTH       # 일
phase = age / LUNAR_MONTH                          # 0~1

illumination = (1 - cos(2 * pi * phase)) / 2       # 0~1

# 위상 이름 매핑 (SPEC § 4.6 표)
IF phase < 0.03 OR phase >= 0.97:
    name, emoji = '신월', '🌑'
ELIF phase < 0.25:
    name, emoji = '초승달', '🌒'
ELIF phase < 0.28:
    name, emoji = '상현달', '🌓'
ELIF phase < 0.47:
    name, emoji = '차오르는 달', '🌔'
ELIF phase < 0.53:
    name, emoji = '보름달', '🌕'
ELIF phase < 0.72:
    name, emoji = '기우는 달', '🌖'
ELIF phase < 0.75:
    name, emoji = '하현달', '🌗'
ELSE:                # phase < 0.97
    name, emoji = '그믐달', '🌘'

RETURN {
  'phase': phase,
  'illumination': illumination,
  'phase_name': name,
  'emoji': emoji,
}
```

### 검증 기준값
| 입력 | 기대 출력 |
|---|---|
| jd = KNOWN_NEW_MOON | phase ≈ 0, illumination ≈ 0, '신월', '🌑' |
| jd = KNOWN_NEW_MOON + LUNAR_MONTH/2 | phase ≈ 0.5, illumination ≈ 1, '보름달', '🌕' (SPEC § 12-5) |
| jd = KNOWN_NEW_MOON + LUNAR_MONTH/4 | phase ≈ 0.25, illumination ≈ 0.5, '상현달', '🌓' |

---

## 7. 데이터 흐름 다이어그램 (Unit 2 관점)

```
관측 요청 (lat, lon, dt_utc, bortle)
        │
        ▼
[Unit 2: ObservationOrchestrator]
        │
        ├── julian.julian_date(dt_utc) ────────► JD
        │
        ├── sidereal.lst_hours(JD, lon) ───────► LST_hours
        │                                            │
        │                                            ▼ (fan-out to all stars)
        ├── for each star in stars.csv:
        │       coordinates.equatorial_to_horizontal(
        │           ra=star.ra, dec=star.dec, lat, lst=LST_hours
        │       ) ─► (alt, az)
        │
        ├── twilight.compute_twilight_times(date_local, lat, lon, tz=+9)
        │                                ─► dict {sunset, sunrise, ...}
        │
        ├── moon.moon_phase(JD) ─► dict {phase, illumination, name, emoji}
        │
        └── (sun.sun_position 은 박명/광공해 효과 검증용으로 옵셔널)
```

---

## 8. 의존성 / 사용 라이브러리

| 모듈 | stdlib import |
|---|---|
| julian | `math` (`floor`), `datetime` |
| sidereal | `math` (`floor`) |
| coordinates | `math` (`sin`, `cos`, `asin`, `atan2`, `radians`, `degrees`) |
| sun | `math` (`sin`, `cos`, `asin`, `atan2`, `radians`, `degrees`) |
| twilight | `math` (`sin`, `cos`, `asin`, `acos`, `atan`, `tan`, `radians`, `degrees`, `floor`), `datetime` (`date`, `datetime`, `timedelta`, `timezone`) |
| moon | `math` (`cos`, `pi`) |

외부 라이브러리: **0** (NFR-7 정책 준수, AstroPy 등 사용 금지).
