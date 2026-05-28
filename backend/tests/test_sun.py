"""Unit tests for ``astronomy.sun`` (SPEC § 4.4)."""

from datetime import datetime, timezone

from astronomy.julian import julian_date
from astronomy.sun import sun_position


def test_summer_solstice_declination():
    """Around the June solstice the Sun's declination is ≈ +23.44°."""
    jd = julian_date(datetime(2026, 6, 21, 0, 0, 0, tzinfo=timezone.utc))
    _ra, dec = sun_position(jd)
    assert abs(dec - 23.44) < 0.5


def test_winter_solstice_declination():
    """Around the December solstice the Sun's declination is ≈ -23.44°."""
    jd = julian_date(datetime(2026, 12, 21, 0, 0, 0, tzinfo=timezone.utc))
    _ra, dec = sun_position(jd)
    assert abs(dec - (-23.44)) < 0.5


def test_equinox_declination():
    """Around the March equinox the Sun's declination is ≈ 0°."""
    jd = julian_date(datetime(2026, 3, 20, 0, 0, 0, tzinfo=timezone.utc))
    _ra, dec = sun_position(jd)
    assert abs(dec) < 1.0


def test_ra_in_range():
    """RA is in [0, 24)."""
    jd = julian_date(datetime(2026, 6, 6, 12, 30, 0, tzinfo=timezone.utc))
    ra, _dec = sun_position(jd)
    assert 0 <= ra < 24


def test_declination_within_obliquity():
    """The Sun's declination is bounded by Earth's obliquity (±23.45°)."""
    jd = julian_date(datetime(2026, 6, 6, 12, 30, 0, tzinfo=timezone.utc))
    _ra, dec = sun_position(jd)
    assert abs(dec) <= 23.5
