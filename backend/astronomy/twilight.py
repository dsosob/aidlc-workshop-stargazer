"""Sunrise/sunset and twilight times (SPEC § 4.5).

Source: Ed Williams' algorithm, based on the U.S. Naval Observatory
"Almanac for Computers" (1990).

Public API:

    compute_twilight_times(date_local, latitude_deg, longitude_deg, tz_offset_hours)
        -> dict[str, datetime | None]
"""

from __future__ import annotations

from datetime import date as _Date
from datetime import datetime, timedelta, timezone
from math import acos, asin, atan, cos, degrees, floor, radians, sin, tan

# Standard zenith values (SPEC § 4.5)
ZENITH_SUNSET = 90.8333          # 90°50' (refraction-corrected)
ZENITH_CIVIL = 96.0
ZENITH_ASTRONOMICAL = 108.0


def _clamp(x: float, lo: float = -1.0, hi: float = 1.0) -> float:
    if x < lo:
        return lo
    if x > hi:
        return hi
    return x


def _compute_event(
    date_local: _Date,
    latitude_deg: float,
    longitude_deg: float,
    tz_offset_hours: float,
    zenith_deg: float,
    is_sunrise: bool,
) -> datetime | None:
    """Compute a single sun-event time (sunrise or sunset for the given zenith).

    Returns:
        timezone-aware datetime in the requested local timezone, or None if
        the event does not occur on this day at this latitude (polar
        day/night).
    """
    n = date_local.timetuple().tm_yday
    lng_hour = longitude_deg / 15

    # Approximate time of event (in days, expressed as day-of-year + fraction)
    if is_sunrise:
        t = n + (6 - lng_hour) / 24
    else:
        t = n + (18 - lng_hour) / 24

    # Sun's mean anomaly (degrees)
    m_deg = 0.9856 * t - 3.289
    m_rad = radians(m_deg)

    # Sun's true longitude (degrees)
    l_deg = m_deg + 1.916 * sin(m_rad) + 0.020 * sin(2 * m_rad) + 282.634
    l_deg %= 360
    l_rad = radians(l_deg)

    # Sun's right ascension; quadrant-adjusted to match L
    ra_deg = degrees(atan(0.91764 * tan(l_rad))) % 360
    l_quadrant = floor(l_deg / 90) * 90
    ra_quadrant = floor(ra_deg / 90) * 90
    ra_deg = ra_deg + (l_quadrant - ra_quadrant)
    ra_hours = ra_deg / 15

    # Sun's declination
    sin_dec = 0.39782 * sin(l_rad)
    cos_dec = cos(asin(_clamp(sin_dec)))

    # Local hour angle
    zenith_rad = radians(zenith_deg)
    lat_rad = radians(latitude_deg)
    cos_h = (cos(zenith_rad) - sin_dec * sin(lat_rad)) / (cos_dec * cos(lat_rad))

    # Polar day/night: event does not occur
    if is_sunrise and cos_h > 1:
        return None
    if (not is_sunrise) and cos_h < -1:
        return None

    h_rad = acos(_clamp(cos_h))
    h_deg = degrees(h_rad)

    if is_sunrise:
        h_hours = (360 - h_deg) / 15
    else:
        h_hours = h_deg / 15

    # Local mean time of event (UT-relative)
    t_local = h_hours + ra_hours - 0.06571 * t - 6.622

    # Convert to UTC, then to requested local timezone
    ut = t_local - lng_hour
    ut = ut % 24
    local_t = (ut + tz_offset_hours) % 24

    hour = int(floor(local_t))
    minute_f = (local_t - hour) * 60
    minute = int(floor(minute_f))
    second = int(round((minute_f - minute) * 60))

    # Edge: rounding may push to 60
    if second >= 60:
        second -= 60
        minute += 1
    if minute >= 60:
        minute -= 60
        hour = (hour + 1) % 24

    tz = timezone(timedelta(hours=tz_offset_hours))
    return datetime(date_local.year, date_local.month, date_local.day,
                    hour, minute, second, tzinfo=tz)


def compute_twilight_times(
    date_local: _Date,
    latitude_deg: float,
    longitude_deg: float,
    tz_offset_hours: float,
) -> dict[str, datetime | None]:
    """Compute sunset, sunrise, and twilight times for a given local date.

    The returned dict has the following keys (each value is a timezone-aware
    datetime in the requested local timezone, or None if the event does not
    occur — polar day/night):

      - sunset:                      sunset on date_local
      - sunrise:                     sunrise on the FOLLOWING day
      - civil_twilight_end:          civil twilight end (zenith=96°),
                                     evening of date_local
      - astronomical_twilight_end:   astronomical twilight end (zenith=108°),
                                     evening of date_local — observation start
      - astronomical_twilight_start: astronomical twilight start on the
                                     FOLLOWING day — observation end

    Args:
        date_local:      Local date.
        latitude_deg:    Observer latitude.
        longitude_deg:   Observer longitude (East positive).
        tz_offset_hours: Local timezone offset from UTC (e.g., 9.0 for KST).
    """
    next_day = date_local + timedelta(days=1)
    return {
        "sunset": _compute_event(
            date_local, latitude_deg, longitude_deg, tz_offset_hours,
            ZENITH_SUNSET, is_sunrise=False,
        ),
        "sunrise": _compute_event(
            next_day, latitude_deg, longitude_deg, tz_offset_hours,
            ZENITH_SUNSET, is_sunrise=True,
        ),
        "civil_twilight_end": _compute_event(
            date_local, latitude_deg, longitude_deg, tz_offset_hours,
            ZENITH_CIVIL, is_sunrise=False,
        ),
        "astronomical_twilight_end": _compute_event(
            date_local, latitude_deg, longitude_deg, tz_offset_hours,
            ZENITH_ASTRONOMICAL, is_sunrise=False,
        ),
        "astronomical_twilight_start": _compute_event(
            next_day, latitude_deg, longitude_deg, tz_offset_hours,
            ZENITH_ASTRONOMICAL, is_sunrise=True,
        ),
    }
