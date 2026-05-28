"""Sun position approximation (SPEC § 4.4).

Source: U.S. Naval Observatory, "Computing Approximate Solar Coordinates".
Accuracy ≈ 1 arcminute over years 2000–2100.
"""

from __future__ import annotations

from math import asin, atan2, cos, degrees, radians, sin


def _clamp(x: float, lo: float = -1.0, hi: float = 1.0) -> float:
    if x < lo:
        return lo
    if x > hi:
        return hi
    return x


def sun_position(jd: float) -> tuple[float, float]:
    """Apparent equatorial coordinates of the Sun.

    Implements SPEC § 4.4::

        D   = JD - 2451545.0
        g   = 357.529 + 0.98560028 * D                  [deg, mean anomaly]
        q   = 280.459 + 0.98564736 * D                  [deg, mean longitude]
        L   = q + 1.915 * sin(g) + 0.020 * sin(2g)      [deg, true longitude]
        e   = 23.439 - 0.00000036 * D                   [deg, obliquity]
        RA  = atan2(cos(e) * sin(L), cos(L))
        Dec = arcsin(sin(e) * sin(L))

    Args:
        jd: Julian Date.

    Returns:
        (ra_hours, dec_deg) where

            ra_hours ∈ [0, 24)
            dec_deg  ∈ approximately [-23.45, 23.45]
    """
    d = jd - 2451545.0

    g_deg = 357.529 + 0.98560028 * d
    q_deg = 280.459 + 0.98564736 * d

    g_rad = radians(g_deg)
    l_deg = q_deg + 1.915 * sin(g_rad) + 0.020 * sin(2 * g_rad)
    e_deg = 23.439 - 0.00000036 * d

    l_rad = radians(l_deg)
    e_rad = radians(e_deg)

    # Right Ascension via atan2 (quadrant-safe)
    ra_rad = atan2(cos(e_rad) * sin(l_rad), cos(l_rad))
    ra_deg = degrees(ra_rad) % 360
    ra_hours = ra_deg / 15

    # Declination
    sin_dec = sin(e_rad) * sin(l_rad)
    sin_dec = _clamp(sin_dec)
    dec_deg = degrees(asin(sin_dec))

    return ra_hours, dec_deg
