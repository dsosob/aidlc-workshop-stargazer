# Domain Entities — Unit 1 `backend-astronomy`

> Unit 1은 **순수 함수 유닛**이므로 정식 도메인 엔티티(클래스 / 데이터베이스 모델)는 없음.
> 입출력은 **primitive types**와 **dict / tuple**로만 표현.

---

## 1. 입력 타입

| 함수 | 입력 타입 |
|---|---|
| `julian_date` | `datetime` (UTC) |
| `days_since_j2000` | `float` (JD) |
| `gmst_hours` | `float` (JD) |
| `lst_hours` | `float` (JD), `float` (longitude_deg) |
| `equatorial_to_horizontal` | `float` × 4 (ra_hours, dec_deg, lat_deg, lst_hours) |
| `sun_position` | `float` (JD) |
| `compute_twilight_times` | `date` (로컬), `float` × 3 (lat, lon, tz_offset_hours) |
| `moon_phase` | `float` (JD) |

---

## 2. 출력 타입

| 함수 | 출력 타입 | 키/요소 의미 |
|---|---|---|
| `julian_date` | `float` | JD |
| `days_since_j2000` | `float` | D (J2000 경과일) |
| `gmst_hours` | `float` | GMST hours [0, 24) |
| `lst_hours` | `float` | LST hours [0, 24) |
| `equatorial_to_horizontal` | `tuple[float, float]` | (alt_deg, az_deg) |
| `sun_position` | `tuple[float, float]` | (ra_hours, dec_deg) |
| `compute_twilight_times` | `dict[str, datetime \| None]` | 5 키 (sunset/sunrise/civil/astro_end/astro_start) |
| `moon_phase` | `dict[str, Any]` | 4 키 (phase, illumination, phase_name, emoji) |

---

## 3. dict 스키마 정의

### 3.1 `compute_twilight_times` 반환

```python
{
  'sunset':                       datetime | None,  # tz-aware (tz_offset 적용)
  'sunrise':                      datetime | None,  # 다음날
  'civil_twilight_end':           datetime | None,
  'astronomical_twilight_end':    datetime | None,  # 관측 시작
  'astronomical_twilight_start':  datetime | None,  # 관측 종료 (다음날 새벽)
}
```

> Unit 2에서는 이 dict를 그대로 Pydantic `SunInfo` 모델로 매핑.

### 3.2 `moon_phase` 반환

```python
{
  'phase':         float,    # ∈ [0.0, 1.0)
  'illumination':  float,    # ∈ [0.0, 1.0]
  'phase_name':    str,      # 한국어, SPEC § 4.6 표 그대로
  'emoji':         str,      # 🌑 ~ 🌘 중 하나
}
```

> Unit 2에서는 이 dict를 그대로 Pydantic `MoonInfo` 모델로 매핑.

---

## 4. 왜 dataclass / class를 안 쓰는가?

본 unit의 모든 함수는 **stateless하고 입력→출력 매핑만 수행**합니다. 클래스를 쓸 가치가 없으며, 다음 이유로 dict / tuple 사용을 고수:

1. **단순성**: 호출자(Unit 2)가 즉시 이해 가능
2. **직렬화 용이**: dict는 Pydantic 모델로 1:1 매핑이 자유로움
3. **테스트 용이**: 단위 테스트에서 `assertAlmostEqual(out['phase'], 0.5)` 형태로 직접 검증
4. **순수성**: 클래스 인스턴스는 hidden state를 유발할 수 있음. 본 unit은 그것을 방지

### 4.1 향후 변경 가능성

만약 별 데이터를 객체화해야 한다면(예: `Star` 클래스), 그것은 Unit 2의 `services/visibility.py`의 책임 영역. Unit 1은 끝까지 함수만 갖는다.

---

## 5. 단위 (Unit) 명시

다른 단위와의 혼동을 막기 위해 함수 이름과 docstring에 단위를 명시:

```python
def lst_hours(jd: float, longitude_deg: float) -> float:
    """Local Sidereal Time in HOURS [0, 24).

    Args:
        jd: Julian Date.
        longitude_deg: Longitude in DEGREES (East positive, e.g., Seoul ≈ 127).

    Returns:
        LST in HOURS, modulo 24.
    """
```

이 패턴을 6 모듈 모두에 적용.
