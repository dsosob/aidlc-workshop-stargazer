# Business Logic Model — Unit 2 `backend-api`

> VisibilityService, RecommendationService, ObservationOrchestrator의 의사코드.
> Unit 1 (`astronomy/*`)의 함수를 import하여 사용. 8920 별 처리는 Pandas DataFrame 벡터화 (NumPy 활용).

---

## 1. `services/data_loader.py` — 메모리 데이터 로더

```
class DataLoader:
    """싱글톤. main.py 시작 시 1회 인스턴스화.
    NFR-3: 메모리 1회 로드 정책 직접 구현.
    """

    def __init__(self, stars_path: Path, constellations_path: Path):
        # CSV 로드
        self._stars = pd.read_csv(stars_path)
        # 정규화: NaN proper/bayer → None
        self._stars["proper"] = self._stars["proper"].where(
            self._stars["proper"].notna() & (self._stars["proper"] != ""), None
        )
        self._stars["bayer"] = self._stars["bayer"].where(
            self._stars["bayer"].notna() & (self._stars["bayer"] != ""), None
        )

        # JSON 로드
        with constellations_path.open(encoding="utf-8") as f:
            raw = json.load(f)
        # dict[code -> entry]로 변환
        self._constellations = {entry["code"]: entry for entry in raw}

    def get_stars(self) -> pd.DataFrame:
        return self._stars            # read-only 사용 (caller가 변경 안 함)

    def get_constellations(self) -> dict[str, dict]:
        return self._constellations
```

---

## 2. `services/visibility.py` — 가시성 계산 (SPEC § FR-3, § 5)

### 2.1 Bortle → 한계 등급 매핑 (SPEC § 5 표)

```
BORTLE_TO_MAG = {
    1: 6.5, 2: 6.3, 3: 6.0, 4: 5.5, 5: 5.0,
    6: 4.5, 7: 4.0, 8: 3.5, 9: 3.0,
}
```

### 2.2 핵심 알고리즘

```
class VisibilityService:
    def __init__(self, data: DataLoader):
        self._data = data

    def bortle_to_limiting_mag(self, bortle: int) -> float:
        return BORTLE_TO_MAG[bortle]

    def compute(self, latitude_deg, longitude_deg, dt_utc, bortle) -> VisibilityResult:
        # === Step 1: 시간 좌표계 ===
        jd = julian_date(dt_utc)
        lst = lst_hours(jd, longitude_deg)

        # === Step 2: 모든 별 Alt/Az 벡터화 ===
        df = self._data.get_stars().copy()      # shallow copy (column 추가용)
        # 도/시 → 라디안 NumPy 배열
        ra_h = df["ra"].to_numpy()
        dec_d = df["dec"].to_numpy()
        h_deg = (lst - ra_h) * 15
        phi = np.radians(latitude_deg)
        delta = np.radians(dec_d)
        h_rad = np.radians(h_deg)
        # Alt
        sin_alt = np.sin(phi)*np.sin(delta) + np.cos(phi)*np.cos(delta)*np.cos(h_rad)
        sin_alt = np.clip(sin_alt, -1.0, 1.0)
        alt = np.degrees(np.arcsin(sin_alt))
        # Az
        sin_az_n = -np.cos(delta) * np.sin(h_rad)
        cos_az_n = np.sin(delta)*np.cos(phi) - np.cos(delta)*np.cos(h_rad)*np.sin(phi)
        az = np.degrees(np.arctan2(sin_az_n, cos_az_n))
        az = np.where(az < 0, az + 360.0, az)
        df["alt"] = alt
        df["az"] = az

        # === Step 3: 한계 등급 + 지평선 위 필터 ===
        mag_limit = self.bortle_to_limiting_mag(bortle)
        visible_df = df[(df["alt"] > 0) & (df["mag"] <= mag_limit)].copy()

        # === Step 4: 별자리별 그룹핑 + ≥2 visible 규칙 (SPEC § FR-3) ===
        constellations_dict = self._data.get_constellations()
        result_constellations = []
        for code, entry in constellations_dict.items():
            con_visible = visible_df[visible_df["con"] == code]
            if len(con_visible) < 2:
                continue   # SPEC § FR-3: 2개 미만이면 별자리 미표시

            # 전체 별 개수: stars.csv의 con==code 전체 (지평선 무관)
            total_in_con = (df["con"] == code).sum()

            # avg altitude (visible stars only)
            avg_alt = float(con_visible["alt"].mean())

            # line_pairs_with_coords: 각 line_pair의 두 hip이 모두 visible_df에 있을 때만
            # 좌표를 첨부 (없으면 그 line은 제외)
            line_pairs_with_coords = self._build_line_pairs(
                entry["line_pairs"], visible_df
            )

            result_constellations.append(ConstellationVisibility(
                code=code,
                name_ko=entry["name_ko"],
                visible_stars=con_visible.to_dict("records"),
                total_stars=int(total_in_con),
                avg_altitude=avg_alt,
                line_pairs_with_coords=line_pairs_with_coords,
            ))

        # === Step 5: 응답용 visible_stars 리스트 ===
        all_visible_stars = visible_df.to_dict("records")

        return VisibilityResult(
            stars=all_visible_stars,
            constellations=result_constellations,
            limiting_magnitude=mag_limit,
        )

    def _build_line_pairs(line_pairs, visible_df) -> list[dict]:
        """line_pairs (HIP A, B) → 두 별의 alt/az 좌표 첨부.
        둘 중 하나라도 visible_df에 없으면 그 line은 결과에서 제외 (선이 끊어진 것처럼 표시)."""
        hip_to_alt_az = {row["hip"]: (row["alt"], row["az"]) for _, row in visible_df.iterrows()}
        out = []
        for a, b in line_pairs:
            if a in hip_to_alt_az and b in hip_to_alt_az:
                a_alt, a_az = hip_to_alt_az[a]
                b_alt, b_az = hip_to_alt_az[b]
                out.append({
                    "from": {"hip": a, "alt": a_alt, "az": a_az},
                    "to": {"hip": b, "alt": b_alt, "az": b_az},
                })
        return out
```

---

## 3. `services/recommendation.py` — 추천 점수 (SPEC § FR-4)

### 3.1 점수 공식

```
score = 0.4 * visibility_pct + 0.35 * altitude_score + 0.25 * star_count_score
```

- `visibility_pct = visible_stars / total_stars` (별자리 내)
- `altitude_score`: SPEC § FR-4 "30°~80° 사이 최고, 정규화 0~1" — **삼각형 커브** (Functional Design 결정):

```
def altitude_score(avg_alt: float) -> float:
    if avg_alt <= 0 or avg_alt >= 90:
        return 0.0
    if 30 <= avg_alt <= 80:
        return 1.0
    if avg_alt < 30:
        return avg_alt / 30                       # 0~30 선형 증가 (0~1)
    return (90 - avg_alt) / 10                    # 80~90 선형 감소 (1~0)
```

- `star_count_score = visible_stars / total_stars` ← **visibility_pct와 동일**

> SPEC § FR-4 본문은 두 항목을 별도로 명시하지만 정의가 사실상 동일. 본 구현은 동일 값을 두 번 사용 (가중치 0.4 + 0.25 = 0.65 → 가시도 비중 강조 효과).

### 3.2 클래스 구조

```
class RecommendationService:
    VISIBILITY_W = 0.4
    ALTITUDE_W = 0.35
    STAR_COUNT_W = 0.25

    def score_constellations(self, vis: VisibilityResult) -> list[ScoredConstellation]:
        out = []
        for con in vis.constellations:
            visible = len(con.visible_stars)
            total = con.total_stars
            visibility_pct = visible / total if total > 0 else 0
            alt_score = altitude_score(con.avg_altitude)
            star_score = visibility_pct           # SPEC § FR-4 정의 동일
            score = (self.VISIBILITY_W * visibility_pct
                     + self.ALTITUDE_W * alt_score
                     + self.STAR_COUNT_W * star_score)
            out.append(ScoredConstellation(
                code=con.code,
                score=round(score * 10, 2),       # 0~10 스케일 (UI 표시용)
                visibility_pct=visibility_pct,
                altitude_score=alt_score,
                star_count_score=star_score,
            ))
        return out

    def top3(self, scored: list[ScoredConstellation]) -> list[str]:
        return [s.code for s in sorted(scored, key=lambda x: x.score, reverse=True)[:3]]
```

> **점수 스케일링**: 내부 점수는 [0, 1] 범위. UI mockup에서 "9.2"처럼 표시되므로 응답 시 `* 10` 적용.

---

## 4. `services/observation.py` — Orchestrator (US-10.1, US-INFO.1)

```
class ObservationOrchestrator:
    def __init__(self, data, visibility, recommendation):
        self._data = data
        self._vis = visibility
        self._rec = recommendation

    def observe(self, req: ObserveRequest) -> ObserveResponse:
        # === Step 1: 가시성 ===
        visibility = self._vis.compute(
            req.latitude, req.longitude, req.datetime_utc, req.bortle_class
        )

        # === Step 2: 점수 + Top 3 ===
        scored = self._rec.score_constellations(visibility)
        scored_by_code = {s.code: s for s in scored}
        top3 = self._rec.top3(scored)

        # === Step 3: 태양/박명 ===
        # local_date = req.datetime_utc를 KST로 변환한 날짜
        kst = timezone(timedelta(hours=9))
        local_date = req.datetime_utc.astimezone(kst).date()
        twilight = compute_twilight_times(local_date, req.latitude, req.longitude, 9.0)

        # === Step 4: 달 ===
        jd = julian_date(req.datetime_utc)
        moon = moon_phase(jd)

        # === Step 5: 응답 조립 ===
        constellations_out = [
            ConstellationOut(
                code=v.code,
                name_ko=v.name_ko,
                score=scored_by_code[v.code].score,
                visible_star_count=len(v.visible_stars),
                total_star_count=v.total_stars,
                avg_altitude=v.avg_altitude,
                line_pairs_with_coords=v.line_pairs_with_coords,
            )
            for v in visibility.constellations
        ]
        return ObserveResponse(
            visible_stars=visibility.stars,
            constellations=constellations_out,
            top3=top3,
            sun=SunInfo(
                sunset=twilight["sunset"],
                sunrise=twilight["sunrise"],
                civil_twilight_end=twilight["civil_twilight_end"],
                astronomical_twilight_end=twilight["astronomical_twilight_end"],
                astronomical_twilight_start=twilight["astronomical_twilight_start"],
            ),
            moon=MoonInfo(**moon),
            limiting_magnitude=visibility.limiting_magnitude,
        )
```

---

## 5. `services/locations.py` & `services/constellations.py`

```
# locations.py
class LocationProvider:
    PRESET = [
        {"key": "seoul-gangnam", "name": "서울 강남", "lat": 37.498, "lon": 127.028, "default_bortle": 8},
        {"key": "seoul-jongno",  "name": "서울 종로", "lat": 37.572, "lon": 126.977, "default_bortle": 8},
        {"key": "busan-haeundae","name": "부산 해운대","lat": 35.163, "lon": 129.160, "default_bortle": 7},
        {"key": "daejeon",       "name": "대전",       "lat": 36.351, "lon": 127.385, "default_bortle": 7},
        {"key": "jeju",          "name": "제주",       "lat": 33.499, "lon": 126.531, "default_bortle": 5},
        {"key": "yeongwol",      "name": "영월",       "lat": 37.184, "lon": 128.462, "default_bortle": 3},
        {"key": "yangyang",      "name": "양양",       "lat": 38.075, "lon": 128.619, "default_bortle": 3},
        {"key": "muju",          "name": "무주",       "lat": 35.922, "lon": 127.661, "default_bortle": 3},
    ]
    def list_locations(self) -> list[Location]:
        return [Location(**p) for p in self.PRESET]


# constellations.py
class ConstellationProvider:
    def __init__(self, data: DataLoader):
        self._data = data

    def get(self, code: str) -> ConstellationDetail | None:
        cons = self._data.get_constellations()
        if code not in cons:
            return None
        entry = cons[code]
        stars_df = self._data.get_stars()
        # 해당 별자리의 별 (mag 오름차순)
        con_stars = stars_df[stars_df["con"] == code].sort_values("mag")
        return ConstellationDetail(
            code=entry["code"],
            name_ko=entry["name_ko"],
            name_en=entry["name_en"],
            name_la=entry["name_la"],
            myth=entry.get("myth", ""),
            stars=[
                ConstellationStarSummary(
                    hip=int(row["hip"]),
                    proper=row["proper"] if pd.notna(row["proper"]) else None,
                    bayer=row["bayer"] if pd.notna(row["bayer"]) else None,
                    mag=float(row["mag"]),
                )
                for _, row in con_stars.iterrows()
            ],
        )
```

---

## 6. `routers/*.py` & `main.py`

```
# main.py
def create_app() -> FastAPI:
    base = Path(__file__).resolve().parent
    data_path = base / "data"          # symlink to ../data
    loader = DataLoader(data_path / "stars.csv", data_path / "constellations.json")
    visibility = VisibilityService(loader)
    recommendation = RecommendationService()
    orchestrator = ObservationOrchestrator(loader, visibility, recommendation)
    location_provider = LocationProvider()
    constellation_provider = ConstellationProvider(loader)

    app = FastAPI(title="StarGazer API", version="0.1.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    # DI: 라우터 모듈에서 주입할 수 있도록 app.state에 저장
    app.state.orchestrator = orchestrator
    app.state.locations = location_provider
    app.state.constellations = constellation_provider

    app.include_router(observe.router)
    app.include_router(locations.router)
    app.include_router(constellations.router)
    return app

app = create_app()
```

---

## 7. 데이터 흐름 (전체)

```
HTTP POST /api/observe (latitude, longitude, datetime_utc, bortle_class)
     │
     ▼ Pydantic ObserveRequest 검증 (422 if invalid)
     ▼
[ObservationOrchestrator.observe(req)]
     │
     ├─ VisibilityService.compute()
     │   ├─ astronomy.julian_date(req.datetime_utc)
     │   ├─ astronomy.lst_hours(jd, lon)
     │   ├─ DataFrame: 8920 별 → NumPy 벡터화 Alt/Az 계산
     │   ├─ filter: alt > 0 AND mag <= bortle_to_limiting_mag
     │   ├─ groupby con, 각 별자리에 ≥2 visible 규칙 적용
     │   └─ build line_pairs_with_coords (양 끝 모두 visible일 때만)
     │
     ├─ RecommendationService.score_constellations()
     │   ├─ altitude_score 삼각형 커브
     │   ├─ visibility_pct = visible/total
     │   ├─ score = 0.4·v + 0.35·a + 0.25·s, scaled *10
     │   └─ top3 = [code, code, code]
     │
     ├─ astronomy.compute_twilight_times(local_date, lat, lon, +9)
     │
     ├─ astronomy.moon_phase(jd)
     │
     └─ assemble ObserveResponse (Pydantic v2 직렬화)
              │
              ▼
HTTP 200 application/json
```

---

## 8. 성능 예산 (NFR-1 ≤500 ms 검증)

각 단계의 측정 가능한 예상 시간:

| 단계 | 예상 시간 |
|---|---|
| Pydantic 검증 | < 1 ms |
| LST 계산 | < 1 ms |
| 8920 별 NumPy Alt/Az | ~5~15 ms |
| 한계 등급 필터 (Pandas) | ~2 ms |
| 별자리 그룹핑 (~88회) | ~10 ms |
| line_pairs 매칭 (88×~10 lines) | ~5 ms |
| 점수 계산 (88개) | < 1 ms |
| 박명 4회 + 달 | < 5 ms |
| Pydantic 응답 직렬화 (~100~1000 stars) | ~30~80 ms |
| **합계** | **~60~120 ms** |

→ NFR-1 ≤500 ms 목표의 약 25% 이내. 충분한 여유.
