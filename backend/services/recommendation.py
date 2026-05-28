"""RecommendationService — score constellations and pick Top 3 (SPEC § FR-4)."""

from __future__ import annotations

from dataclasses import dataclass

from services.visibility import ConstellationVisibility, VisibilityResult


@dataclass(frozen=True)
class ScoredConstellation:
    code: str
    score: float                 # 0.0–10.0 (UI scale)
    visibility_pct: float
    altitude_score: float
    star_count_score: float


def altitude_score(avg_alt: float) -> float:
    """Triangle curve over altitude — peaks at 30°–80°, zero outside (SPEC § FR-4).

    - alt ≤ 0   or alt ≥ 90  → 0.0
    - 0 < alt < 30           → linear 0 → 1
    - 30 ≤ alt ≤ 80          → 1.0
    - 80 < alt < 90          → linear 1 → 0
    """
    if avg_alt <= 0 or avg_alt >= 90:
        return 0.0
    if avg_alt < 30:
        return avg_alt / 30.0
    if avg_alt <= 80:
        return 1.0
    return (90.0 - avg_alt) / 10.0


class RecommendationService:
    """Pure compute, stateless."""

    VISIBILITY_W = 0.4
    ALTITUDE_W = 0.35
    STAR_COUNT_W = 0.25

    def score_constellations(self, vis: VisibilityResult) -> list[ScoredConstellation]:
        scored: list[ScoredConstellation] = []
        for con in vis.constellations:
            visible = len(con.visible_stars)
            total = con.total_stars
            visibility_pct = visible / total if total > 0 else 0.0
            alt_s = altitude_score(con.avg_altitude)
            star_s = visibility_pct  # SPEC § FR-4: same definition
            score = (
                self.VISIBILITY_W * visibility_pct
                + self.ALTITUDE_W * alt_s
                + self.STAR_COUNT_W * star_s
            )
            scored.append(
                ScoredConstellation(
                    code=con.code,
                    score=round(score * 10.0, 2),  # UI scale 0–10
                    visibility_pct=visibility_pct,
                    altitude_score=alt_s,
                    star_count_score=star_s,
                )
            )
        return scored

    @staticmethod
    def top3(scored: list[ScoredConstellation]) -> list[str]:
        ordered = sorted(scored, key=lambda s: s.score, reverse=True)
        return [s.code for s in ordered[:3]]
