"""Unit tests for ``services.recommendation``.

Covers:
    - altitude_score triangle curve (SPEC § FR-4)
    - Score formula correctness
    - top3 ordering
"""

from services.recommendation import RecommendationService, altitude_score
from services.visibility import (
    ConstellationVisibility,
    VisibilityResult,
)


def test_altitude_score_below_horizon():
    assert altitude_score(0) == 0.0
    assert altitude_score(-10) == 0.0


def test_altitude_score_zenith_zero():
    """Above 90° (impossible but boundary): 0."""
    assert altitude_score(90) == 0.0
    assert altitude_score(95) == 0.0


def test_altitude_score_low_linear():
    """Linear ramp from 0 → 1 over [0°, 30°]."""
    assert abs(altitude_score(15) - 0.5) < 1e-9
    assert abs(altitude_score(30) - 1.0) < 1e-9


def test_altitude_score_plateau():
    """1.0 across [30°, 80°]."""
    for a in (30, 45, 60, 80):
        assert altitude_score(a) == 1.0


def test_altitude_score_high_linear():
    """Linear ramp from 1 → 0 over [80°, 90°]."""
    assert abs(altitude_score(85) - 0.5) < 1e-9
    assert abs(altitude_score(89) - 0.1) < 1e-9


def _make_constellation(
    code: str,
    visible: int,
    total: int,
    avg_alt: float,
) -> ConstellationVisibility:
    visible_stars = [{"hip": i, "alt": avg_alt, "az": 0.0} for i in range(visible)]
    return ConstellationVisibility(
        code=code,
        name_ko=code,
        visible_stars=visible_stars,
        total_stars=total,
        avg_altitude=avg_alt,
        line_pairs_with_coords=[],
    )


def test_score_formula_matches_spec():
    """Score should equal 0.4·v + 0.35·a + 0.25·s, scaled ×10."""
    rec = RecommendationService()
    con = _make_constellation("UMa", visible=7, total=7, avg_alt=60.0)
    vis = VisibilityResult(stars=[], constellations=[con], limiting_magnitude=4.0)

    scored = rec.score_constellations(vis)
    assert len(scored) == 1
    s = scored[0]
    # All visible (1.0), altitude on plateau (1.0) → score = (0.4 + 0.35 + 0.25) * 10 = 10
    assert abs(s.score - 10.0) < 1e-6


def test_top3_orders_by_score_desc():
    rec = RecommendationService()
    cons = [
        _make_constellation("Low", visible=2, total=10, avg_alt=10.0),
        _make_constellation("Mid", visible=5, total=10, avg_alt=45.0),
        _make_constellation("High", visible=10, total=10, avg_alt=60.0),
        _make_constellation("Tied", visible=10, total=10, avg_alt=60.0),
    ]
    vis = VisibilityResult(stars=[], constellations=cons, limiting_magnitude=4.0)
    scored = rec.score_constellations(vis)
    top3 = rec.top3(scored)
    assert top3[0] in ("High", "Tied")
    assert top3[1] in ("High", "Tied")
    assert top3[2] == "Mid"


def test_top3_handles_fewer_than_three():
    rec = RecommendationService()
    cons = [_make_constellation("Only", visible=2, total=2, avg_alt=45.0)]
    vis = VisibilityResult(stars=[], constellations=cons, limiting_magnitude=4.0)
    scored = rec.score_constellations(vis)
    assert rec.top3(scored) == ["Only"]
