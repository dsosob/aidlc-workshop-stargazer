"""ConstellationProvider — fetch full constellation detail by IAU code."""

from __future__ import annotations

import pandas as pd

from models.response import ConstellationDetail, ConstellationStarSummary
from services.data_loader import DataLoader


class ConstellationProvider:
    def __init__(self, data: DataLoader) -> None:
        self._data = data

    def get(self, code: str) -> ConstellationDetail | None:
        cons = self._data.get_constellations()
        entry = cons.get(code)
        if entry is None:
            return None

        stars_df = self._data.get_stars()
        con_stars = stars_df[stars_df["con"] == code].sort_values("mag")

        stars: list[ConstellationStarSummary] = []
        for row in con_stars.itertuples(index=False):
            proper = getattr(row, "proper", None)
            if isinstance(proper, float) and pd.isna(proper):
                proper = None
            bayer = getattr(row, "bayer", None)
            if isinstance(bayer, float) and pd.isna(bayer):
                bayer = None
            stars.append(
                ConstellationStarSummary(
                    hip=int(row.hip),
                    proper=proper,
                    bayer=bayer,
                    mag=float(row.mag),
                )
            )

        return ConstellationDetail(
            code=entry.get("code", code),
            name_ko=entry.get("name_ko", code),
            name_en=entry.get("name_en", ""),
            name_la=entry.get("name_la", ""),
            myth=entry.get("myth", ""),
            stars=stars,
        )
