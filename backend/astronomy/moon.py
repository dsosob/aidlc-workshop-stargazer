"""Moon phase computation (SPEC § 4.6)."""

from __future__ import annotations

from math import cos, pi

LUNAR_MONTH = 29.530588853     # Synodic month in days
KNOWN_NEW_MOON_JD = 2451550.1  # 2000-01-06 18:14 UTC

_TWO_PI = 2.0 * pi


def moon_phase(jd: float) -> dict:
    """Compute Moon phase, illumination fraction and Korean phase name.

    Implements SPEC § 4.6::

        age          = (JD - KNOWN_NEW_MOON_JD) mod LUNAR_MONTH
        phase        = age / LUNAR_MONTH                  ∈ [0, 1)
        illumination = (1 - cos(2π · phase)) / 2          ∈ [0, 1]

    Phase name mapping (SPEC § 4.6 table) — Korean::

        0.00–0.03  신월         🌑
        0.03–0.25  초승달        🌒
        0.25–0.28  상현달        🌓
        0.28–0.47  차오르는 달    🌔
        0.47–0.53  보름달        🌕
        0.53–0.72  기우는 달      🌖
        0.72–0.75  하현달        🌗
        0.75–0.97  그믐달        🌘
        0.97–1.00  신월         🌑

    Args:
        jd: Julian Date.

    Returns:
        dict with keys:

            phase:        float ∈ [0, 1)
            illumination: float ∈ [0, 1]
            phase_name:   str (Korean)
            emoji:        str (Unicode moon emoji)
    """
    age = (jd - KNOWN_NEW_MOON_JD) % LUNAR_MONTH
    phase = age / LUNAR_MONTH
    illumination = (1 - cos(_TWO_PI * phase)) / 2

    if phase < 0.03 or phase >= 0.97:
        name, emoji = "신월", "🌑"
    elif phase < 0.25:
        name, emoji = "초승달", "🌒"
    elif phase < 0.28:
        name, emoji = "상현달", "🌓"
    elif phase < 0.47:
        name, emoji = "차오르는 달", "🌔"
    elif phase < 0.53:
        name, emoji = "보름달", "🌕"
    elif phase < 0.72:
        name, emoji = "기우는 달", "🌖"
    elif phase < 0.75:
        name, emoji = "하현달", "🌗"
    else:  # phase < 0.97
        name, emoji = "그믐달", "🌘"

    return {
        "phase": phase,
        "illumination": illumination,
        "phase_name": name,
        "emoji": emoji,
    }
