"""Sidereal Time computations (SPEC § 4.2).

Source: U.S. Naval Observatory.
"""

from __future__ import annotations

from math import floor

# SPEC § 4.2 constants
_GMST_C0 = 6.697375
_GMST_C1 = 0.065709824279
_GMST_C2 = 1.0027379


def gmst_hours(jd: float) -> float:
    """Greenwich Mean Sidereal Time in HOURS, modulo 24.

    Implements SPEC § 4.2::

        JD0  = JD of preceding 0h UTC
        DUT  = JD0 - 2451545.0
        H    = UTC hours past 0h (decimal)
        GMST = mod(6.697375 + 0.065709824279*DUT + 1.0027379*H, 24)

    Args:
        jd: Julian Date.

    Returns:
        GMST in hours, in [0, 24).
    """
    # Half-day boundary: JD is centered at noon UTC, so the JD of 0h UTC of
    # the same calendar day is given by floor(jd - 0.5) + 0.5.
    jd0 = floor(jd - 0.5) + 0.5
    dut = jd0 - 2451545.0
    h = (jd - jd0) * 24

    gmst = _GMST_C0 + _GMST_C1 * dut + _GMST_C2 * h
    gmst = gmst % 24
    return gmst


def lst_hours(jd: float, longitude_deg: float) -> float:
    """Local Sidereal Time in HOURS [0, 24).

    Args:
        jd: Julian Date.
        longitude_deg: Longitude in DEGREES (East positive, e.g., Seoul ≈ 127).

    Returns:
        LST in hours, modulo 24.
    """
    return (gmst_hours(jd) + longitude_deg / 15) % 24
