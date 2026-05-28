"""Unit tests for ``astronomy.coordinates`` (SPEC § 4.3)."""

import math

from astronomy.coordinates import equatorial_to_horizontal

SEOUL_LAT = 37.498
SEOUL_LON = 127.028


def test_zenith_star():
    """A star at (RA=LST, Dec=lat) is at the zenith (alt ≈ 90°)."""
    lst = 12.0
    lat = 37.5
    alt, _az = equatorial_to_horizontal(
        ra_hours=lst, dec_deg=lat, lat_deg=lat, lst_hours=lst,
    )
    assert abs(alt - 90.0) < 0.01


def test_polaris_at_seoul():
    """Polaris (RA ≈ 2.53h, Dec ≈ 89.26°) at Seoul: alt ≈ φ, az ≈ 0° (north)."""
    polaris_ra = 2.530   # hours
    polaris_dec = 89.264  # degrees
    lst = 6.0  # arbitrary; Polaris is circumpolar at Seoul

    alt, az = equatorial_to_horizontal(
        ra_hours=polaris_ra,
        dec_deg=polaris_dec,
        lat_deg=SEOUL_LAT,
        lst_hours=lst,
    )

    # alt ≈ latitude (within ~1° for Polaris)
    assert abs(alt - SEOUL_LAT) < 1.0
    # az ≈ 0° (north). Allow wrap-around toward 360°.
    az_from_north = min(az, 360 - az)
    assert az_from_north < 5.0


def test_azimuth_in_range():
    """Azimuth is always in [0, 360)."""
    _alt, az = equatorial_to_horizontal(
        ra_hours=12.0, dec_deg=-30.0, lat_deg=SEOUL_LAT, lst_hours=18.0,
    )
    assert 0 <= az < 360


def test_altitude_in_range():
    """Altitude is always in [-90, 90] over a sweep of inputs."""
    for lst in (0.0, 6.0, 12.0, 18.0):
        for ra in (0.0, 6.0, 12.0, 18.0):
            for dec in (-89.0, -45.0, 0.0, 45.0, 89.0):
                alt, _ = equatorial_to_horizontal(ra, dec, SEOUL_LAT, lst)
                assert -90.0 <= alt <= 90.0


def test_floating_point_safe_at_extremes():
    """Inputs that would push sin_alt past 1 must not raise (clamping)."""
    lat = 37.5000001
    alt, _ = equatorial_to_horizontal(
        ra_hours=12.0, dec_deg=lat, lat_deg=lat, lst_hours=12.0,
    )
    assert not math.isnan(alt)
    assert -90.0 <= alt <= 90.0
