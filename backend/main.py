"""StarGazer FastAPI application factory."""

from __future__ import annotations

import logging
import os
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from routers import constellations as constellations_router
from routers import locations as locations_router
from routers import observe as observe_router
from services.constellations import ConstellationProvider
from services.data_loader import DataLoader
from services.locations import LocationProvider
from services.observation import ObservationOrchestrator
from services.recommendation import RecommendationService
from services.visibility import VisibilityService

logger = logging.getLogger(__name__)

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


def _resolve_data_dir() -> Path:
    """Resolve the data directory.

    Default: ``backend/data/`` (symlink to the workspace ``data/``).
    Override with the ``STARGAZER_DATA_DIR`` env var.
    """
    env = os.environ.get("STARGAZER_DATA_DIR")
    if env:
        return Path(env).resolve()
    return Path(__file__).resolve().parent / "data"


def create_app() -> FastAPI:
    data_dir = _resolve_data_dir()
    stars_csv = data_dir / "stars.csv"
    constellations_json = data_dir / "constellations.json"

    if not stars_csv.exists() or not constellations_json.exists():
        raise FileNotFoundError(
            f"Data files not found in {data_dir}. "
            f"Did you create the symlink? `ln -s ../data backend/data`"
        )

    # 1) Singletons (NFR-3: load once)
    data = DataLoader(stars_csv=stars_csv, constellations_json=constellations_json)
    visibility = VisibilityService(data)
    recommendation = RecommendationService()
    orchestrator = ObservationOrchestrator(data, visibility, recommendation)
    location_provider = LocationProvider()
    constellation_provider = ConstellationProvider(data)

    app = FastAPI(
        title="StarGazer API",
        version="0.1.0",
        description="별자리 관측 플래너 — SPEC.md § 7 준수",
    )

    # 2) CORS for the Vite dev server
    app.add_middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
        allow_credentials=False,
    )

    # 3) Generic 500 handler — never leak stack traces
    @app.exception_handler(Exception)
    async def _generic_exception_handler(_request: Request, exc: Exception):
        logger.exception("Unhandled exception", exc_info=exc)
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})

    # 4) DI via app.state
    app.state.orchestrator = orchestrator
    app.state.locations = location_provider
    app.state.constellations = constellation_provider

    # 5) Mount routers
    app.include_router(observe_router.router)
    app.include_router(locations_router.router)
    app.include_router(constellations_router.router)

    return app


app = create_app()
