"""Equatorial → Horizontal coordinate conversion (SPEC § 4.3)."""

from __future__ import annotations

from math import asin, atan2, cos, degrees, radians, sin


def _clamp(x: float, lo: float = -1.0, hi: float = 1.0) -> float:
    """Clamp x into [lo, hi].

    Used to protect ``asin`` from floating-point overflow (e.g.,
    ``1.0000000003`` produced by accumulated rounding errors).
    """
    if x < lo:
        return lo
    if x > hi:
        return hi
    return x


def equatorial_to_horizontal(
    ra_hours: float,
    dec_deg: float,
    lat_deg: float,
    lst_hours: float,
) -> tuple[float, float]:
    """Convert equatorial (RA, Dec) to horizontal (Alt, Az) in DEGREES.

    Implements SPEC § 4.3::

        h            = (LST - RA) * 15                             [degrees]
        sin(Alt)     = sin(φ)·sin(δ) + cos(φ)·cos(δ)·cos(h)
        cos(Alt)·sin(Az) = -cos(δ)·sin(h)
        cos(Alt)·cos(Az) =  sin(δ)·cos(φ) - cos(δ)·cos(h)·sin(φ)

    Args:
        ra_hours:  Right Ascension in HOURS [0, 24).
        dec_deg:   Declination in DEGREES [-90, 90].
        lat_deg:   Observer latitude in DEGREES [-90, 90].
        lst_hours: Local Sidereal Time in HOURS [0, 24).

    Returns:
        (alt_deg, az_deg) where

            alt_deg ∈ [-90, 90]   (90° = zenith, 0° = horizon, negative = below)
            az_deg  ∈ [0, 360)    (north = 0°, east = 90°, south = 180°, west = 270°)
    """
    # Hour angle in degrees
    h_deg = (lst_hours - ra_hours) * 15

    phi = radians(lat_deg)
    delta = radians(dec_deg)
    h = radians(h_deg)

    # Altitude
    sin_alt = sin(phi) * sin(delta) + cos(phi) * cos(delta) * cos(h)
    sin_alt = _clamp(sin_alt)
    alt_deg = degrees(asin(sin_alt))

    # Azimuth — atan2 covers all four quadrants safely
    sin_az_num = -cos(delta) * sin(h)
    cos_az_num = sin(delta) * cos(phi) - cos(delta) * cos(h) * sin(phi)
    az_deg = degrees(atan2(sin_az_num, cos_az_num))

    if az_deg < 0:
        az_deg += 360.0

    return alt_deg, az_deg
