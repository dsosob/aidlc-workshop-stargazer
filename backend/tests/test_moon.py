"""Unit tests for ``astronomy.moon`` (SPEC § 4.6).

Includes
--------
- SPEC § 12-5: Full moon → illumination ≈ 100%
"""

from astronomy.moon import KNOWN_NEW_MOON_JD, LUNAR_MONTH, moon_phase


def test_new_moon_at_known_jd():
    """At ``KNOWN_NEW_MOON_JD`` the Moon is in the New Moon phase."""
    out = moon_phase(KNOWN_NEW_MOON_JD)
    # phase wraps near 0 — accept either side of zero
    assert out["phase"] < 0.01 or out["phase"] > 0.99
    assert out["illumination"] < 0.05
    assert out["phase_name"] == "신월"
    assert out["emoji"] == "🌑"


def test_full_moon_illumination_spec_12_5():
    """SPEC § 12-5: half a synodic month after New Moon → illumination ≈ 100%."""
    jd = KNOWN_NEW_MOON_JD + LUNAR_MONTH / 2
    out = moon_phase(jd)
    assert abs(out["phase"] - 0.5) < 0.01
    assert abs(out["illumination"] - 1.0) < 0.05
    assert out["phase_name"] == "보름달"
    assert out["emoji"] == "🌕"


def test_first_quarter():
    """Mid-상현달 (phase ≈ 0.265) → 상현달, illumination ≈ 60%.

    Note: An exact LUNAR_MONTH/4 falls at the boundary phase=0.25, where
    floating-point rounding can flip between 초승달/상현달. We sample inside
    the documented 상현달 window (0.25–0.28).
    """
    jd = KNOWN_NEW_MOON_JD + LUNAR_MONTH * 0.265
    out = moon_phase(jd)
    assert abs(out["phase"] - 0.265) < 0.01
    assert 0.5 < out["illumination"] < 0.8
    assert out["phase_name"] == "상현달"
    assert out["emoji"] == "🌓"


def test_last_quarter():
    """3/4 month after New Moon → 하현달."""
    jd = KNOWN_NEW_MOON_JD + 3 * LUNAR_MONTH / 4
    out = moon_phase(jd)
    assert abs(out["phase"] - 0.75) < 0.01
    assert out["phase_name"] == "하현달"


def test_phase_in_range():
    """For arbitrary JD, phase ∈ [0, 1) and illumination ∈ [0, 1]."""
    for jd in (2451545.0, 2461198.0, KNOWN_NEW_MOON_JD - 100):
        out = moon_phase(jd)
        assert 0.0 <= out["phase"] < 1.0
        assert 0.0 <= out["illumination"] <= 1.0


def test_required_keys():
    """The returned dict has the four documented keys."""
    out = moon_phase(2451545.0)
    assert set(out.keys()) == {"phase", "illumination", "phase_name", "emoji"}
