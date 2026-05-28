"""Unit tests for LocationProvider and ConstellationProvider."""

from pathlib import Path

import pytest

from services.constellations import ConstellationProvider
from services.data_loader import DataLoader
from services.locations import LocationProvider

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


@pytest.fixture(scope="module")
def loader() -> DataLoader:
    return DataLoader(
        stars_csv=DATA_DIR / "stars.csv",
        constellations_json=DATA_DIR / "constellations.json",
    )


def test_locations_has_eight_cities():
    locs = LocationProvider().list_locations()
    keys = [loc.key for loc in locs]
    assert len(locs) == 8
    expected = {"seoul-gangnam", "seoul-jongno", "busan-haeundae", "daejeon",
                "jeju", "yeongwol", "yangyang", "muju"}
    assert set(keys) == expected


def test_locations_lat_lon_within_range():
    for loc in LocationProvider().list_locations():
        assert -90 <= loc.lat <= 90
        assert -180 <= loc.lon <= 180
        assert 1 <= loc.default_bortle <= 9


def test_seoul_gangnam_coordinates():
    """SPEC § FR-1 reference."""
    locs = LocationProvider().list_locations()
    gangnam = next(l for l in locs if l.key == "seoul-gangnam")
    assert abs(gangnam.lat - 37.498) < 1e-3
    assert abs(gangnam.lon - 127.028) < 1e-3
    assert gangnam.default_bortle == 8


def test_constellation_uma_detail(loader: DataLoader):
    """Ursa Major exists and has stars sorted by magnitude."""
    provider = ConstellationProvider(loader)
    detail = provider.get("UMa")
    assert detail is not None
    assert detail.code == "UMa"
    assert detail.name_ko == "큰곰자리"
    assert len(detail.stars) > 0
    mags = [s.mag for s in detail.stars]
    assert mags == sorted(mags)  # ascending


def test_unknown_constellation_returns_none(loader: DataLoader):
    provider = ConstellationProvider(loader)
    assert provider.get("XXX") is None
