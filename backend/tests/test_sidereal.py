"""Unit tests for ``astronomy.sidereal`` (SPEC § 4.2)."""

from datetime import datetime, timezone

from astronomy.julian import julian_date
from astronomy.sidereal import gmst_hours, lst_hours


def test_gmst_at_j2000_noon():
    """At J2000 12:00 UTC, GMST is approximately 18.697 hours.

    Reference: USNO standard (~1 second tolerance).
    """
    jd = julian_date(datetime(2000, 1, 1, 12, 0, 0, tzinfo=timezone.utc))
    gmst = gmst_hours(jd)
    # 1 second ≈ 1/3600 hour ≈ 2.78e-4
    assert abs(gmst - 18.697374558) < 1e-3


def test_gmst_in_range():
    """GMST is always in [0, 24)."""
    jd = julian_date(datetime(2026, 6, 6, 0, 0, 0, tzinfo=timezone.utc))
    gmst = gmst_hours(jd)
    assert 0 <= gmst < 24


def test_lst_offset_by_longitude():
    """LST = GMST + longitude/15 (mod 24)."""
    jd = julian_date(datetime(2026, 6, 6, 12, 30, 0, tzinfo=timezone.utc))
    gmst = gmst_hours(jd)
    lst = lst_hours(jd, 127.028)  # Seoul Gangnam
    expected = (gmst + 127.028 / 15) % 24
    assert abs(lst - expected) < 1e-9


def test_lst_seoul_in_range():
    """LST at Seoul is in [0, 24)."""
    jd = julian_date(datetime(2026, 6, 6, 12, 30, 0, tzinfo=timezone.utc))
    lst = lst_hours(jd, 127.028)
    assert 0 <= lst < 24


def test_gmst_advances_with_time():
    """GMST advances at the sidereal rate (~1.0027 hour per UT hour)."""
    jd1 = julian_date(datetime(2026, 6, 6, 0, 0, 0, tzinfo=timezone.utc))
    jd2 = julian_date(datetime(2026, 6, 6, 1, 0, 0, tzinfo=timezone.utc))
    gmst1 = gmst_hours(jd1)
    gmst2 = gmst_hours(jd2)
    delta = (gmst2 - gmst1) % 24
    assert abs(delta - 1.0027379) < 1e-3
