"""GET /api/locations — preset Korean cities (US-1.1)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from models.response import Location
from services.locations import LocationProvider

router = APIRouter()


def get_provider(request: Request) -> LocationProvider:
    return request.app.state.locations


@router.get("/api/locations", response_model=list[Location])
def list_locations(
    provider: LocationProvider = Depends(get_provider),
) -> list[Location]:
    return provider.list_locations()
