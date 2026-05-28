"""DataLoader — read stars.csv and constellations.json once at startup.

NFR-3: in-memory only, no DB / external cache.
"""

from __future__ import annotations

import json
from pathlib import Path

import pandas as pd


class DataLoader:
    """Loads star catalog and constellation definitions once at startup.

    Call ``get_stars()`` and ``get_constellations()`` for read-only access.
    """

    def __init__(self, stars_csv: Path, constellations_json: Path) -> None:
        self._stars = pd.read_csv(stars_csv)
        # Normalise empty / NaN proper / bayer to None for clean JSON output.
        for col in ("proper", "bayer"):
            if col in self._stars.columns:
                self._stars[col] = self._stars[col].where(
                    self._stars[col].notna() & (self._stars[col] != ""),
                    None,
                )

        with constellations_json.open(encoding="utf-8") as f:
            raw = json.load(f)
        if isinstance(raw, list):
            self._constellations: dict[str, dict] = {entry["code"]: entry for entry in raw}
        elif isinstance(raw, dict):
            self._constellations = raw
        else:
            raise ValueError(f"Unexpected constellations JSON root type: {type(raw)}")

        # Pre-compute total stars per constellation (NFR Design § 1.4).
        self._total_count_by_con: dict[str, int] = (
            self._stars.groupby("con").size().astype(int).to_dict()
        )

    def get_stars(self) -> pd.DataFrame:
        """Return the star DataFrame. Caller must NOT mutate."""
        return self._stars

    def get_constellations(self) -> dict[str, dict]:
        """Return the constellation dict keyed by IAU 3-letter code."""
        return self._constellations

    def total_star_count(self, code: str) -> int:
        """Pre-computed total number of stars in a constellation (independent of visibility)."""
        return self._total_count_by_con.get(code, 0)
