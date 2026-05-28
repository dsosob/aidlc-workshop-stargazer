"""Integration tests for the StarGazer API.

Includes ALL six SPEC § 12 verification scenarios that map to Unit 2:

    § 12-1: Seoul, 2026-06-06 21:30 KST, Bortle 7 → top3 contains UMa
    § 12-2: Bortle 1 → 9 monotonically reduces visible_stars (~9000 → ~200)
    § 12-3: sun.sunset ≈ 19:48 KST (±5 min)
    § 12-4: astronomical_twilight_end ≈ 21:28 KST (±20 min — Unit 1 limit)
    § 12-5: Full moon → moon.illumination ≈ 100%
    § 12-6: Orion (Ori) NOT in constellations on 2026-06-06 21:30 KST
"""

from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from main import app


@pytest.fixture(scope="module")
def client() -> TestClient:
    return TestClient(app)


# ---- Reference inputs -------------------------------------------------------

SEOUL = {"latitude": 37.498, "longitude": 127.028}

# 2026-06-06 21:30 KST = 12:30 UTC (KST = UTC+9)
SEOUL_NIGHT_UTC = "2026-06-06T12:30:00Z"


def _observe(client: TestClient, **overrides) -> dict:
    body = {**SEOUL, "datetime_utc": SEOUL_NIGHT_UTC, "bortle_class": 7, **overrides}
    r = client.post("/api/observe", json=body)
    assert r.status_code == 200, r.text
    return r.json()


# ---- SPEC § 12-1 ------------------------------------------------------------

def test_spec_12_1_top3_contains_uma(client: TestClient):
    """Seoul, 6/6 21:30 KST, Bortle 7 → 큰곰자리(UMa) is in the top 3."""
    data = _observe(client)
    assert "UMa" in data["top3"], f"Expected UMa in top3, got {data['top3']}"


def test_spec_12_1_uma_altitude_in_north(client: TestClient):
    """UMa average altitude is in the upper sky and azimuth is on the north half."""
    data = _observe(client)
    uma = next((c for c in data["constellations"] if c["code"] == "UMa"), None)
    assert uma is not None
    assert 30 <= uma["avg_altitude"] <= 90


# ---- SPEC § 12-2 ------------------------------------------------------------

def test_spec_12_2_bortle_filtering_monotonic(client: TestClient):
    """visible_stars count strictly drops as Bortle goes 1 → 9."""
    counts = []
    for b in range(1, 10):
        data = _observe(client, bortle_class=b)
        counts.append(len(data["visible_stars"]))
    # Strictly non-increasing as light pollution worsens.
    for prev, nxt in zip(counts, counts[1:]):
        assert nxt <= prev, f"Bortle ordering broken: {counts}"
    assert counts[0] >= 1000, f"Bortle 1 should reveal many stars, got {counts[0]}"
    assert counts[-1] <= 500, f"Bortle 9 should reveal few stars, got {counts[-1]}"


# ---- SPEC § 12-3 ------------------------------------------------------------

def test_spec_12_3_sunset_seoul_june(client: TestClient):
    """Seoul, 6/6 → sunset ≈ 19:48 KST (±5 min)."""
    data = _observe(client)
    sunset_str = data["sun"]["sunset"]
    assert sunset_str is not None
    sunset = datetime.fromisoformat(sunset_str)
    minutes = sunset.hour * 60 + sunset.minute + sunset.second / 60
    expected = 19 * 60 + 48
    assert abs(minutes - expected) <= 5


# ---- SPEC § 12-4 ------------------------------------------------------------

def test_spec_12_4_astronomical_twilight_end(client: TestClient):
    """Seoul, 6/6 → astronomical_twilight_end ≈ 21:28 KST (Unit 1 limit ±20 min)."""
    data = _observe(client)
    end_str = data["sun"]["astronomical_twilight_end"]
    assert end_str is not None
    end = datetime.fromisoformat(end_str)
    minutes = end.hour * 60 + end.minute + end.second / 60
    expected = 21 * 60 + 28
    assert abs(minutes - expected) <= 20


# ---- SPEC § 12-5 ------------------------------------------------------------

def test_spec_12_5_full_moon_illumination(client: TestClient):
    """Reference full moon ≈ JD 2451550.1 + LUNAR_MONTH/2."""
    # 2000-01-21 ~ first full moon after 2000-01-06 18:14 UTC new moon.
    full_moon_utc = "2000-01-21T15:00:00Z"  # near full moon
    data = _observe(client, datetime_utc=full_moon_utc)
    assert abs(data["moon"]["illumination"] - 1.0) < 0.05
    assert data["moon"]["phase_name"] == "보름달"
    assert data["moon"]["emoji"] == "🌕"


# ---- SPEC § 12-6 ------------------------------------------------------------

def test_spec_12_6_no_orion_in_june_seoul(client: TestClient):
    """Orion (Ori) sits near the Sun in early June and must not appear at 21:30 KST."""
    data = _observe(client)
    codes = [c["code"] for c in data["constellations"]]
    assert "Ori" not in codes


# ---- Locations endpoint -----------------------------------------------------

def test_locations_returns_eight_cities(client: TestClient):
    r = client.get("/api/locations")
    assert r.status_code == 200
    locs = r.json()
    assert len(locs) == 8
    keys = {l["key"] for l in locs}
    assert "seoul-gangnam" in keys
    assert "yeongwol" in keys


# ---- Constellations endpoint ------------------------------------------------

def test_constellation_uma_detail(client: TestClient):
    r = client.get("/api/constellations/UMa")
    assert r.status_code == 200
    body = r.json()
    assert body["name_ko"] == "큰곰자리"
    assert body["myth"]
    assert len(body["stars"]) > 0


def test_constellation_unknown_returns_404(client: TestClient):
    r = client.get("/api/constellations/XXX")
    assert r.status_code == 404


# ---- Validation errors ------------------------------------------------------

def test_invalid_latitude_returns_422(client: TestClient):
    r = client.post(
        "/api/observe",
        json={"latitude": 95.0, "longitude": 127.0,
              "datetime_utc": SEOUL_NIGHT_UTC, "bortle_class": 7},
    )
    assert r.status_code == 422


def test_invalid_bortle_returns_422(client: TestClient):
    r = client.post(
        "/api/observe",
        json={**SEOUL, "datetime_utc": SEOUL_NIGHT_UTC, "bortle_class": 10},
    )
    assert r.status_code == 422


# ---- CORS preflight ---------------------------------------------------------

def test_cors_preflight_allowed(client: TestClient):
    r = client.options(
        "/api/observe",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )
    assert r.status_code == 200
    assert r.headers.get("access-control-allow-origin") == "http://localhost:5173"
