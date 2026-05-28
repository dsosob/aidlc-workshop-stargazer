"""POST /api/observe — main observation endpoint (US-10.1, US-INFO.1)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from models.request import ObserveRequest
from models.response import ObserveResponse
from services.observation import ObservationOrchestrator

router = APIRouter()


def get_orchestrator(request: Request) -> ObservationOrchestrator:
    return request.app.state.orchestrator


@router.post("/api/observe", response_model=ObserveResponse)
def observe(
    req: ObserveRequest,
    orch: ObservationOrchestrator = Depends(get_orchestrator),
) -> ObserveResponse:
    """Compute the night-sky observation result for the given location/time/Bortle.

    The handler is sync on purpose — the underlying compute is CPU-bound
    (NumPy vectorisation), so FastAPI runs it in its thread pool.
    """
    return orch.observe(req)
