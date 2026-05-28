"""GET /api/constellations/{code} — constellation detail (US-6.1)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Request

from models.response import ConstellationDetail
from services.constellations import ConstellationProvider

router = APIRouter()


def get_provider(request: Request) -> ConstellationProvider:
    return request.app.state.constellations


@router.get("/api/constellations/{code}", response_model=ConstellationDetail)
def get_constellation(
    code: str,
    provider: ConstellationProvider = Depends(get_provider),
) -> ConstellationDetail:
    detail = provider.get(code)
    if detail is None:
        raise HTTPException(status_code=404, detail=f"Constellation '{code}' not found")
    return detail
