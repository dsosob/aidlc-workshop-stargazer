"""Unit tests for ``astronomy.julian`` (SPEC § 4.1)."""

from datetime import datetime, timezone

from astronomy.julian import days_since_j2000, julian_date


def test_j2000_epoch_exact():
    """2000-01-01 12:00:00 UTC is exactly JD 2451545.0 (J2000.0 epoch)."""
    jd = julian_date(datetime(2000, 1, 1, 12, 0, 0, tzinfo=timezone.utc))
    assert abs(jd - 2451545.0) < 1e-9


def test_unix_epoch():
    """1970-01-01 00:00:00 UTC corresponds to JD 2440587.5."""
    jd = julian_date(datetime(1970, 1, 1, 0, 0, 0, tzinfo=timezone.utc))
    assert abs(jd - 2440587.5) < 1e-9


def test_naive_datetime_treated_as_utc():
    """Naive datetimes are interpreted as UTC."""
    jd_naive = julian_date(datetime(2000, 1, 1, 12, 0, 0))
    jd_aware = julian_date(datetime(2000, 1, 1, 12, 0, 0, tzinfo=timezone.utc))
    assert abs(jd_naive - jd_aware) < 1e-9


def test_seoul_workshop_date():
    """SPEC § 12-1 reference: 2026-06-06 12:30 UTC ≈ JD 2461198.0208."""
    jd = julian_date(datetime(2026, 6, 6, 12, 30, 0, tzinfo=timezone.utc))
    assert abs(jd - 2461198.0208) < 1e-3


def test_days_since_j2000_round_trip():
    """``days_since_j2000(jd) + 2451545.0`` equals ``jd``."""
    jd = julian_date(datetime(2026, 6, 6, 12, 30, 0, tzinfo=timezone.utc))
    d = days_since_j2000(jd)
    assert abs((d + 2451545.0) - jd) < 1e-9
