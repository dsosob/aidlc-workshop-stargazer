"""StarGazer Astronomy Engine.

SPEC.md § 4의 천문 알고리즘을 외부 라이브러리 없이 직접 구현한 모듈.
모든 함수는 순수 함수 (I/O · 전역 상태 · side effect 없음).

Modules
-------
- julian:      Julian Date (SPEC § 4.1)
- sidereal:    Greenwich/Local Sidereal Time (SPEC § 4.2)
- coordinates: 적도 → 지평 좌표 변환 (SPEC § 4.3)
- sun:         태양 좌표 근사 (SPEC § 4.4)
- twilight:    일몰/일출 + 시민/항해/천문 박명 (SPEC § 4.5)
- moon:        달 위상 (SPEC § 4.6)
"""

from astronomy.coordinates import equatorial_to_horizontal
from astronomy.julian import days_since_j2000, julian_date
from astronomy.moon import KNOWN_NEW_MOON_JD, LUNAR_MONTH, moon_phase
from astronomy.sidereal import gmst_hours, lst_hours
from astronomy.sun import sun_position
from astronomy.twilight import (
    ZENITH_ASTRONOMICAL,
    ZENITH_CIVIL,
    ZENITH_SUNSET,
    compute_twilight_times,
)

__all__ = [
    "julian_date",
    "days_since_j2000",
    "gmst_hours",
    "lst_hours",
    "equatorial_to_horizontal",
    "sun_position",
    "compute_twilight_times",
    "moon_phase",
    "ZENITH_SUNSET",
    "ZENITH_CIVIL",
    "ZENITH_ASTRONOMICAL",
    "LUNAR_MONTH",
    "KNOWN_NEW_MOON_JD",
]
