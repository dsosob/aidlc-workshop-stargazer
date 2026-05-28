"""Unit tests for ``services.visibility`` (SPEC § 5, § FR-3)."""

import pytest

from services.visibility import BORTLE_TO_MAG, VisibilityService


def test_bortle_to_limiting_mag_full_table():
    """All 9 Bortle classes map per SPEC § 5."""
    expected = {1: 6.5, 2: 6.3, 3: 6.0, 4: 5.5, 5: 5.0,
                6: 4.5, 7: 4.0, 8: 3.5, 9: 3.0}
    assert BORTLE_TO_MAG == expected


def test_bortle_invalid_raises():
    from services.data_loader import DataLoader  # heavy fixture, but compute() is irrelevant here

    class _DummyLoader:
        def get_stars(self): ...
        def get_constellations(self): ...
        def total_star_count(self, _): return 0

    svc = VisibilityService(_DummyLoader())  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        svc.bortle_to_limiting_mag(0)
    with pytest.raises(ValueError):
        svc.bortle_to_limiting_mag(10)


def test_line_pairs_only_when_both_endpoints_visible():
    """If either endpoint is not in the visible map, the line is skipped."""
    pairs = [[1, 2], [2, 3], [3, 4]]
    visible = {1: (10.0, 0.0), 2: (12.0, 5.0)}
    out = VisibilityService._build_line_pairs(pairs, visible)
    # Only pair [1,2] has both endpoints visible.
    assert len(out) == 1
    assert out[0]["from"]["hip"] == 1
    assert out[0]["to"]["hip"] == 2
