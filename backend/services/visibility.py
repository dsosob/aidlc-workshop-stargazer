"""VisibilityService — Bortle filtering, Alt/Az computation, constellation grouping.

Implements SPEC § 5 (Bortle table) and SPEC § FR-3 (visibility filter,
≥ 2 visible stars per constellation).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime

import numpy as np
import pandas as pd

from astronomy.julian import julian_date
from astronomy.sidereal import lst_hours
from services.data_loader import DataLoader

# SPEC § 5 — Bortle class to limiting magnitude.
BORTLE_TO_MAG: dict[int, float] = {
    1: 6.5, 2: 6.3, 3: 6.0, 4: 5.5, 5: 5.0,
    6: 4.5, 7: 4.0, 8: 3.5, 9: 3.0,
}

MIN_VISIBLE_STARS_PER_CONSTELLATION = 2


@dataclass(frozen=True)
class StarVisibility:
    hip: int
    ra: float
    dec: float
    mag: float
    proper: str | None
    con: str
    alt: float
    az: float

    def to_dict(self) -> dict:
        return {
            "hip": self.hip,
            "ra": self.ra,
            "dec": self.dec,
            "mag": self.mag,
            "proper": self.proper,
            "con": self.con,
            "alt": self.alt,
            "az": self.az,
        }


@dataclass(frozen=True)
class ConstellationVisibility:
    code: str
    name_ko: str
    visible_stars: list[dict]
    total_stars: int
    avg_altitude: float
    line_pairs_with_coords: list[dict]


@dataclass(frozen=True)
class VisibilityResult:
    stars: list[dict] = field(default_factory=list)
    constellations: list[ConstellationVisibility] = field(default_factory=list)
    limiting_magnitude: float = 0.0


class VisibilityService:
    def __init__(self, data: DataLoader) -> None:
        self._data = data

    @staticmethod
    def bortle_to_limiting_mag(bortle: int) -> float:
        """Map Bortle class (1–9) to limiting magnitude (SPEC § 5)."""
        if bortle not in BORTLE_TO_MAG:
            raise ValueError(f"Bortle class must be 1–9, got {bortle}")
        return BORTLE_TO_MAG[bortle]

    def compute(
        self,
        latitude_deg: float,
        longitude_deg: float,
        dt_utc: datetime,
        bortle: int,
    ) -> VisibilityResult:
        """Compute Alt/Az for every star, filter by Bortle and horizon,
        then group by constellation with the ≥ 2 visible rule."""
        jd = julian_date(dt_utc)
        lst = lst_hours(jd, longitude_deg)

        stars = self._data.get_stars()

        # Vectorised Alt/Az (NumPy) — see SPEC § 4.3.
        ra_h = stars["ra"].to_numpy()
        dec_d = stars["dec"].to_numpy()
        h_deg = (lst - ra_h) * 15.0

        phi = np.radians(latitude_deg)
        delta = np.radians(dec_d)
        h_rad = np.radians(h_deg)

        sin_phi, cos_phi = np.sin(phi), np.cos(phi)
        sin_alt = sin_phi * np.sin(delta) + cos_phi * np.cos(delta) * np.cos(h_rad)
        sin_alt = np.clip(sin_alt, -1.0, 1.0)
        alt = np.degrees(np.arcsin(sin_alt))

        sin_az_n = -np.cos(delta) * np.sin(h_rad)
        cos_az_n = np.sin(delta) * cos_phi - np.cos(delta) * np.cos(h_rad) * sin_phi
        az = np.degrees(np.arctan2(sin_az_n, cos_az_n))
        az = np.where(az < 0, az + 360.0, az)

        df = stars.copy()
        df["alt"] = alt
        df["az"] = az

        mag_limit = self.bortle_to_limiting_mag(bortle)
        visible_df = df[(df["alt"] > 0) & (df["mag"] <= mag_limit)].copy()
        # All stars above the horizon (regardless of magnitude). Used to draw
        # constellation outlines so the recognisable shape is preserved even
        # when a few stars are too faint for the chosen Bortle class.
        above_horizon_df = df[df["alt"] > 0]

        constellations_dict = self._data.get_constellations()
        result_constellations: list[ConstellationVisibility] = []

        # Pre-build hip → (alt, az) lookup for ALL above-horizon stars (for line
        # drawing — preserves constellation shape).
        hip_to_alt_az_above_horizon: dict[int, tuple[float, float]] = {
            int(row.hip): (float(row.alt), float(row.az))
            for row in above_horizon_df[["hip", "alt", "az"]].itertuples(index=False)
        }

        for code, entry in constellations_dict.items():
            con_visible = visible_df[visible_df["con"] == code]
            if len(con_visible) < MIN_VISIBLE_STARS_PER_CONSTELLATION:
                continue

            total = self._data.total_star_count(code)
            avg_alt = float(con_visible["alt"].mean())

            visible_records = self._df_to_star_dicts(con_visible)
            line_pairs_with_coords = self._build_line_pairs(
                entry.get("line_pairs", []), hip_to_alt_az_above_horizon
            )

            result_constellations.append(
                ConstellationVisibility(
                    code=code,
                    name_ko=entry.get("name_ko", code),
                    visible_stars=visible_records,
                    total_stars=int(total),
                    avg_altitude=avg_alt,
                    line_pairs_with_coords=line_pairs_with_coords,
                )
            )

        all_visible = self._df_to_star_dicts(visible_df)

        return VisibilityResult(
            stars=all_visible,
            constellations=result_constellations,
            limiting_magnitude=float(mag_limit),
        )

    @staticmethod
    def _df_to_star_dicts(df: pd.DataFrame) -> list[dict]:
        """Convert a star DataFrame slice to plain dicts in the response format."""
        out: list[dict] = []
        for row in df.itertuples(index=False):
            proper = getattr(row, "proper", None)
            if isinstance(proper, float) and pd.isna(proper):
                proper = None
            out.append(
                {
                    "hip": int(row.hip),
                    "ra": float(row.ra),
                    "dec": float(row.dec),
                    "mag": float(row.mag),
                    "proper": proper,
                    "con": str(row.con),
                    "alt": float(row.alt),
                    "az": float(row.az),
                }
            )
        return out

    @staticmethod
    def _build_line_pairs(
        line_pairs: list[list[int]],
        hip_to_alt_az: dict[int, tuple[float, float]],
    ) -> list[dict]:
        """Build line pairs only when both endpoints are visible (SPEC § FR-3)."""
        out: list[dict] = []
        for pair in line_pairs:
            if len(pair) != 2:
                continue
            a, b = int(pair[0]), int(pair[1])
            if a in hip_to_alt_az and b in hip_to_alt_az:
                a_alt, a_az = hip_to_alt_az[a]
                b_alt, b_az = hip_to_alt_az[b]
                out.append(
                    {
                        "from": {"hip": a, "alt": a_alt, "az": a_az},
                        "to": {"hip": b, "alt": b_alt, "az": b_az},
                    }
                )
        return out
