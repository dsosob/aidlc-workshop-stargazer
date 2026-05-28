"""Request models for the StarGazer API (SPEC § 7)."""

from datetime import datetime

from pydantic import BaseModel, Field


class ObserveRequest(BaseModel):
    """Input for ``POST /api/observe``."""

    latitude: float = Field(..., ge=-90, le=90, description="Observer latitude (degrees)")
    longitude: float = Field(..., ge=-180, le=180, description="Observer longitude (degrees, East positive)")
    datetime_utc: datetime = Field(..., description="Observation time (UTC, ISO 8601)")
    bortle_class: int = Field(..., ge=1, le=9, description="Bortle dark-sky class (1=darkest, 9=city center)")
