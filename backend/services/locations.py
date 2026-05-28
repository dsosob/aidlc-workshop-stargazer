"""LocationProvider — preset list of Korean cities (SPEC § FR-1)."""

from __future__ import annotations

from models.response import Location


class LocationProvider:
    PRESET: list[dict] = [
        {"key": "seoul-gangnam", "name": "서울 강남",   "lat": 37.498, "lon": 127.028, "default_bortle": 8},
        {"key": "seoul-jongno",  "name": "서울 종로",   "lat": 37.572, "lon": 126.977, "default_bortle": 8},
        {"key": "busan-haeundae","name": "부산 해운대", "lat": 35.163, "lon": 129.160, "default_bortle": 7},
        {"key": "daejeon",       "name": "대전",        "lat": 36.351, "lon": 127.385, "default_bortle": 7},
        {"key": "jeju",          "name": "제주",        "lat": 33.499, "lon": 126.531, "default_bortle": 5},
        {"key": "yeongwol",      "name": "영월",        "lat": 37.184, "lon": 128.462, "default_bortle": 3},
        {"key": "yangyang",      "name": "양양",        "lat": 38.075, "lon": 128.619, "default_bortle": 3},
        {"key": "muju",          "name": "무주",        "lat": 35.922, "lon": 127.661, "default_bortle": 3},
    ]

    def list_locations(self) -> list[Location]:
        return [Location(**p) for p in self.PRESET]
