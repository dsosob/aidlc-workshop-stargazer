"""Julian Date computations (SPEC § 4.1)."""

from __future__ import annotations

from datetime import datetime, timezone
from math import floor


def julian_date(dt_utc: datetime) -> float:
    """Julian Date in DAYS for the given UTC datetime.

    Implements the formula in SPEC § 4.1::

        JD = 367*Y - floor(7*(Y + floor((M+9)/12))/4)
                   + floor(275*M/9) + D + 1721013.5 + UT/24

    Args:
        dt_utc: UTC datetime. If timezone-aware, it is first converted to UTC.
                If naive, it is interpreted as UTC.

    Returns:
        Julian Date (float). For 2000-01-01 12:00:00 UTC this is exactly
        2451545.0 (the J2000.0 epoch).
    """
    if dt_utc.tzinfo is not None:
        dt_utc = dt_utc.astimezone(timezone.utc).replace(tzinfo=None)

    y = dt_utc.year
    m = dt_utc.month
    d = dt_utc.day
    ut = (
        dt_utc.hour
        + dt_utc.minute / 60
        + dt_utc.second / 3600
        + dt_utc.microsecond / 3.6e9
    )

    jd = (
        367 * y
        - floor(7 * (y + floor((m + 9) / 12)) / 4)
        + floor(275 * m / 9)
        + d
        + 1721013.5
        + ut / 24
    )
    return jd


def days_since_j2000(jd: float) -> float:
    """Days elapsed since the J2000.0 epoch (= JD 2451545.0)."""
    return jd - 2451545.0
