"""ObservationOrchestrator — assembles ``POST /api/observe`` response."""

from __future__ import annotations

from datetime import timedelta, timezone

from astronomy.julian import julian_date
from astronomy.moon import moon_phase
from astronomy.twilight import compute_twilight_times
from models.request import ObserveRequest
from models.response import (
    ConstellationOut,
    LinePairWithCoords,
    MoonInfo,
    ObserveResponse,
    StarPoint,
    SunInfo,
    VisibleStar,
)
from services.data_loader import DataLoader
from services.recommendation import RecommendationService
from services.visibility import VisibilityService

KST = timezone(timedelta(hours=9))
KST_OFFSET_HOURS = 9.0


class ObservationOrchestrator:
    def __init__(
        self,
        data: DataLoader,
        visibility: VisibilityService,
        recommendation: RecommendationService,
    ) -> None:
        self._data = data
        self._vis = visibility
        self._rec = recommendation

    def observe(self, req: ObserveRequest) -> ObserveResponse:
        # 1. Visibility filtering and Alt/Az
        vis = self._vis.compute(
            latitude_deg=req.latitude,
            longitude_deg=req.longitude,
            dt_utc=req.datetime_utc,
            bortle=req.bortle_class,
        )

        # 2. Score and Top 3
        scored = self._rec.score_constellations(vis)
        scored_by_code = {s.code: s for s in scored}
        top3 = self._rec.top3(scored)

        # 3. Twilight (KST date for the observation)
        local_date = req.datetime_utc.astimezone(KST).date()
        twilight = compute_twilight_times(
            local_date, req.latitude, req.longitude, KST_OFFSET_HOURS
        )

        # 4. Moon phase
        jd = julian_date(req.datetime_utc)
        moon = moon_phase(jd)

        # 5. Assemble response
        constellations_out: list[ConstellationOut] = []
        for con in vis.constellations:
            score_obj = scored_by_code.get(con.code)
            score_value = score_obj.score if score_obj is not None else 0.0
            line_pairs = [
                LinePairWithCoords(
                    **{
                        "from": StarPoint(**lp["from"]),
                        "to": StarPoint(**lp["to"]),
                    }
                )
                for lp in con.line_pairs_with_coords
            ]
            constellations_out.append(
                ConstellationOut(
                    code=con.code,
                    name_ko=con.name_ko,
                    score=score_value,
                    visible_star_count=len(con.visible_stars),
                    total_star_count=con.total_stars,
                    avg_altitude=con.avg_altitude,
                    line_pairs_with_coords=line_pairs,
                )
            )

        return ObserveResponse(
            visible_stars=[VisibleStar(**s) for s in vis.stars],
            constellations=constellations_out,
            top3=top3,
            sun=SunInfo(**twilight),
            moon=MoonInfo(**moon),
            limiting_magnitude=vis.limiting_magnitude,
        )
