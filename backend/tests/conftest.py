"""Shared pytest fixtures and tolerance constants for backend tests."""

import pytest

# Tolerances tuned to NFR-2: Alt/Az ≤ 1°, twilight ≤ 5 min, illumination ≤ 5%.
ALT_AZ_TOL_DEG = 1.0
TIME_TOL_MINUTES = 5
ANGLE_TOL_DEG = 0.5
ILLUMINATION_TOL = 0.05


@pytest.fixture
def tolerances() -> dict:
    return {
        "alt_az_deg": ALT_AZ_TOL_DEG,
        "time_min": TIME_TOL_MINUTES,
        "angle_deg": ANGLE_TOL_DEG,
        "illumination": ILLUMINATION_TOL,
    }
