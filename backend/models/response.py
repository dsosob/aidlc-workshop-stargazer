"""Response models for the StarGazer API (SPEC § 7 mirror)."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class VisibleStar(BaseModel):
    hip: int
    ra: float
    dec: float
    mag: float
    proper: Optional[str] = None
    con: str
    alt: float
    az: float


class StarPoint(BaseModel):
    hip: int
    alt: float
    az: float


class LinePairWithCoords(BaseModel):
    """One constellation line: ``from`` and ``to`` star points with Alt/Az."""

    # ``from`` is a Python keyword — use alias to expose the JSON key as ``from``.
    from_: StarPoint = Field(..., alias="from")
    to: StarPoint

    model_config = ConfigDict(populate_by_name=True)


class ConstellationOut(BaseModel):
    code: str
    name_ko: str
    score: float
    visible_star_count: int
    total_star_count: int
    avg_altitude: float
    line_pairs_with_coords: list[LinePairWithCoords]


class SunInfo(BaseModel):
    sunset: Optional[datetime] = None
    sunrise: Optional[datetime] = None
    civil_twilight_end: Optional[datetime] = None
    astronomical_twilight_end: Optional[datetime] = None
    astronomical_twilight_start: Optional[datetime] = None


class MoonInfo(BaseModel):
    phase: float
    illumination: float
    phase_name: str
    emoji: str


class ObserveResponse(BaseModel):
    visible_stars: list[VisibleStar]
    constellations: list[ConstellationOut]
    top3: list[str]
    sun: SunInfo
    moon: MoonInfo
    limiting_magnitude: float


class Location(BaseModel):
    key: str
    name: str
    lat: float
    lon: float
    default_bortle: int


class ConstellationStarSummary(BaseModel):
    hip: int
    proper: Optional[str] = None
    bayer: Optional[str] = None
    mag: float


class ConstellationDetail(BaseModel):
    code: str
    name_ko: str
    name_en: str
    name_la: str
    myth: str
    stars: list[ConstellationStarSummary]
