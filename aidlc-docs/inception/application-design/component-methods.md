# Component Methods — StarGazer Application Design

> 메서드/함수 **시그니처와 입출력 타입**만 명시. 상세 비즈니스 규칙은 Construction Phase의 Functional Design에서 정의.
> Python은 type hint, TypeScript는 interface로 표기.

---

## Backend — Unit 1: AstronomyEngine

### `backend/astronomy/julian.py`
```python
def julian_date(dt_utc: datetime) -> float:
    """SPEC § 4.1 — JD = 367*Y - floor(...) + ... + 1721013.5 + UT/24"""

def days_since_j2000(jd: float) -> float:
    """JD - 2451545.0"""
```

### `backend/astronomy/sidereal.py`
```python
def gmst_hours(jd: float) -> float:
    """SPEC § 4.2 — Greenwich Mean Sidereal Time (hours, mod 24)"""

def lst_hours(jd: float, longitude_deg: float) -> float:
    """Local Sidereal Time = (GMST + longitude/15) mod 24"""
```

### `backend/astronomy/coordinates.py`
```python
def equatorial_to_horizontal(
    ra_hours: float,
    dec_deg: float,
    lat_deg: float,
    lst_hours: float,
) -> tuple[float, float]:
    """SPEC § 4.3 — returns (alt_deg, az_deg)
    az: 북=0°, 동=90°, 음수면 +360
    """
```

### `backend/astronomy/sun.py`
```python
def sun_position(jd: float) -> tuple[float, float]:
    """SPEC § 4.4 — returns (ra_hours, dec_deg) of the Sun, ~1 arcmin accuracy"""
```

### `backend/astronomy/twilight.py`
```python
def compute_twilight_times(
    date_local: date,
    latitude_deg: float,
    longitude_deg: float,
    tz_offset_hours: float,
) -> dict[str, datetime | None]:
    """SPEC § 4.5 — Ed Williams 알고리즘.
    returns dict with keys:
      - sunset
      - sunrise (다음날)
      - civil_twilight_end
      - astronomical_twilight_end (관측 시작)
      - astronomical_twilight_start (관측 종료, 다음날 새벽)
    값이 None이면 해가 뜨지 않거나 지지 않음.
    """
```

### `backend/astronomy/moon.py`
```python
def moon_phase(jd: float) -> dict:
    """SPEC § 4.6 — returns dict with:
      - phase: float (0~1)
      - illumination: float (0~1)
      - phase_name: str (한국어)
      - emoji: str
    """
```

---

## Backend — Unit 2: API + Services

### `backend/services/data_loader.py`
```python
class DataLoader:
    """싱글톤. main.py 시작 시 1회 인스턴스화."""

    def __init__(self, stars_path: Path, constellations_path: Path) -> None: ...

    def get_stars(self) -> pd.DataFrame:
        """columns: hip, ra, dec, mag, spect, con, proper, dist, bayer"""

    def get_constellations(self) -> dict[str, dict]:
        """key: IAU 약어(예: 'UMa'), value: {code, name_ko, name_en, name_la, line_pairs, myth}"""
```

### `backend/services/visibility.py`
```python
@dataclass
class StarVisibility:
    hip: int
    ra: float
    dec: float
    mag: float
    proper: str | None
    con: str
    alt: float
    az: float

@dataclass
class ConstellationVisibility:
    code: str
    name_ko: str
    visible_stars: list[StarVisibility]
    total_stars: int
    avg_altitude: float
    line_pairs_with_coords: list[dict]  # SPEC § 7 응답 스키마

@dataclass
class VisibilityResult:
    stars: list[StarVisibility]
    constellations: list[ConstellationVisibility]
    limiting_magnitude: float

class VisibilityService:
    def __init__(self, data: DataLoader): ...

    def bortle_to_limiting_mag(self, bortle: int) -> float:
        """SPEC § 5 매핑 (1→6.5 ... 9→3.0)"""

    def compute(
        self,
        latitude_deg: float,
        longitude_deg: float,
        dt_utc: datetime,
        bortle: int,
    ) -> VisibilityResult:
        """전체 가시성 계산:
        1) JD/LST 계산
        2) 모든 별 Alt/Az 계산
        3) Alt > 0 + mag <= limiting filtering
        4) 별자리 그룹화 + ≥2 가시 별 규칙
        """
```

### `backend/services/recommendation.py`
```python
@dataclass
class ScoredConstellation:
    code: str
    score: float
    visibility_pct: float
    altitude_score: float
    star_count_score: float

class RecommendationService:
    VISIBILITY_WEIGHT = 0.4
    ALTITUDE_WEIGHT = 0.35
    STAR_COUNT_WEIGHT = 0.25

    def score_constellations(
        self, visibility: VisibilityResult
    ) -> list[ScoredConstellation]:
        """각 ConstellationVisibility에 대해 점수 계산"""

    def top3(self, scored: list[ScoredConstellation]) -> list[str]:
        """점수 내림차순 상위 3개 코드"""

    def _altitude_score(self, avg_alt: float) -> float:
        """30°~80° 사이 최고, 정규화 0~1 (Functional Design에서 곡선 확정)"""
```

### `backend/services/observation.py`
```python
class ObservationOrchestrator:
    def __init__(
        self,
        data: DataLoader,
        visibility: VisibilityService,
        recommendation: RecommendationService,
    ): ...

    def observe(self, req: ObserveRequest) -> ObserveResponse:
        """1) visibility.compute()
        2) recommendation.score + top3
        3) astronomy.compute_twilight_times()
        4) astronomy.moon_phase()
        5) 응답 객체 조립 (SPEC § 7)
        """
```

### `backend/services/locations.py`
```python
class LocationProvider:
    PRESET = [
        {"key": "seoul-gangnam", "name": "서울 강남", "lat": 37.498, "lon": 127.028, "default_bortle": 8},
        # ... 8개 (SPEC § FR-1 표 그대로)
    ]

    def list_locations(self) -> list[Location]: ...
```

### `backend/services/constellations.py`
```python
class ConstellationProvider:
    def __init__(self, data: DataLoader): ...

    def get(self, code: str) -> ConstellationDetail | None:
        """code(IAU 약어) → name + myth + 소속 별 목록(stars.csv에서 con==code 필터, mag 오름차순)"""
```

### `backend/routers/observe.py`
```python
@router.post("/api/observe", response_model=ObserveResponse)
async def observe(req: ObserveRequest, orch: ObservationOrchestrator = Depends(...)) -> ObserveResponse: ...
```

### `backend/routers/locations.py`
```python
@router.get("/api/locations", response_model=list[Location])
async def list_locations(provider: LocationProvider = Depends(...)) -> list[Location]: ...
```

### `backend/routers/constellations.py`
```python
@router.get("/api/constellations/{code}", response_model=ConstellationDetail)
async def get_constellation(code: str, provider: ConstellationProvider = Depends(...)) -> ConstellationDetail: ...
    # 404 if not found
```

### `backend/main.py`
```python
def create_app() -> FastAPI:
    """앱 팩토리:
    1) DataLoader 인스턴스화 (서버 시작 시 1회 메모리 로드)
    2) Services 인스턴스화 후 DI 컨테이너에 등록
    3) Routers 마운트
    4) CORS 미들웨어 추가 (localhost:5173 허용)
    5) FastAPI 앱 반환
    """

app = create_app()
```

### `backend/models/request.py`
```python
class ObserveRequest(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    datetime_utc: datetime  # ISO 8601 UTC
    bortle_class: int = Field(ge=1, le=9)
```

### `backend/models/response.py`
```python
class VisibleStar(BaseModel):
    hip: int
    ra: float
    dec: float
    mag: float
    proper: str | None
    con: str
    alt: float
    az: float

class StarPoint(BaseModel):
    hip: int
    alt: float
    az: float

class LinePairWithCoords(BaseModel):
    from_: StarPoint = Field(alias="from")
    to: StarPoint
    class Config:
        populate_by_name = True

class ConstellationOut(BaseModel):
    code: str
    name_ko: str
    score: float
    visible_star_count: int
    total_star_count: int
    avg_altitude: float
    line_pairs_with_coords: list[LinePairWithCoords]

class SunInfo(BaseModel):
    sunset: datetime | None
    sunrise: datetime | None
    civil_twilight_end: datetime | None
    astronomical_twilight_end: datetime | None
    astronomical_twilight_start: datetime | None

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
    proper: str | None
    bayer: str | None
    mag: float

class ConstellationDetail(BaseModel):
    code: str
    name_ko: str
    name_en: str
    name_la: str
    myth: str
    stars: list[ConstellationStarSummary]
```

---

## Frontend — Unit 3: TypeScript

### `src/types/api.ts`
```typescript
export interface ObserveRequest {
  latitude: number;
  longitude: number;
  datetime_utc: string;        // ISO 8601 UTC
  bortle_class: number;        // 1~9
}

export interface VisibleStar {
  hip: number;
  ra: number;
  dec: number;
  mag: number;
  proper: string | null;
  con: string;
  alt: number;
  az: number;
}

export interface StarPoint { hip: number; alt: number; az: number; }
export interface LinePairWithCoords { from: StarPoint; to: StarPoint; }

export interface ConstellationOut {
  code: string;
  name_ko: string;
  score: number;
  visible_star_count: number;
  total_star_count: number;
  avg_altitude: number;
  line_pairs_with_coords: LinePairWithCoords[];
}

export interface SunInfo {
  sunset: string | null;
  sunrise: string | null;
  civil_twilight_end: string | null;
  astronomical_twilight_end: string | null;
  astronomical_twilight_start: string | null;
}

export interface MoonInfo {
  phase: number;
  illumination: number;
  phase_name: string;
  emoji: string;
}

export interface ObserveResponse {
  visible_stars: VisibleStar[];
  constellations: ConstellationOut[];
  top3: string[];
  sun: SunInfo;
  moon: MoonInfo;
  limiting_magnitude: number;
}

export interface Location {
  key: string;
  name: string;
  lat: number;
  lon: number;
  default_bortle: number;
}

export interface ConstellationDetail {
  code: string;
  name_ko: string;
  name_en: string;
  name_la: string;
  myth: string;
  stars: { hip: number; proper: string | null; bayer: string | null; mag: number }[];
}
```

### `src/api/client.ts`
```typescript
const BASE_URL = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000';

async function request<T>(path: string, init?: RequestInit): Promise<T> { /* fetch + 4xx/5xx → throw */ }

export const apiClient = {
  observe(req: ObserveRequest): Promise<ObserveResponse> {
    return request('/api/observe', { method: 'POST', body: JSON.stringify(req), headers: { 'Content-Type': 'application/json' } });
  },
  listLocations(): Promise<Location[]> { return request('/api/locations'); },
  getConstellation(code: string): Promise<ConstellationDetail> { return request(`/api/constellations/${code}`); },
};
```

### `src/store.ts` (Zustand)
```typescript
interface InputState {
  latitude: number;
  longitude: number;
  locationKey: string | null;
  date: string;          // 'YYYY-MM-DD' (KST)
  time: string;          // 'HH:MM' (KST)
  bortle: number;
}

interface AppState {
  input: InputState;
  lastResponse: ObserveResponse | null;
  selectedCode: string | null;
  errorMessage: string | null;
  isLoading: boolean;

  setInput(patch: Partial<InputState>): void;
  setLocation(loc: Location): void;
  setResponse(res: ObserveResponse): void;
  setError(msg: string | null): void;
  selectConstellation(code: string | null): void;
  setLoading(v: boolean): void;
  dismissError(): void;
}

export const useStore = create<AppState>((set) => ({ /* ... */ }));
```

### `src/hooks/useObserve.ts`
```typescript
export function useObserve(): void {
  // 1) Subscribe to store.input
  // 2) On change → setLoading(true); debounce 300ms; apiClient.observe(req)
  // 3) On success → setResponse + setLoading(false) + setError(null)
  // 4) On error → setError(메시지) + setLoading(false). lastResponse 유지.
}
```

### `src/components/Controls.tsx`
```typescript
interface ControlsProps {
  locations: Location[];
}
export function Controls({ locations }: ControlsProps): JSX.Element { /* ... */ }
```

### `src/components/SkyMap.tsx`
```typescript
interface SkyMapProps {
  data: ObserveResponse | null;
  highlightCode?: string | null;
  onSelect: (code: string) => void;
  size?: number; // default 600 (모바일 375)
}
export function SkyMap(props: SkyMapProps): JSX.Element { /* SVG */ }

// 좌표 변환 헬퍼 (export internal)
export function altAzToXY(alt: number, az: number, radius: number): { x: number; y: number };
```

### `src/components/InfoPanel.tsx`
```typescript
interface InfoPanelProps { sun: SunInfo; moon: MoonInfo; }
export function InfoPanel(props: InfoPanelProps): JSX.Element;
```

### `src/components/Top3Panel.tsx`
```typescript
interface Top3PanelProps { top3: string[]; constellations: ConstellationOut[]; onSelect: (code: string) => void; }
```

### `src/components/ConstellationDetail.tsx`
```typescript
// store에서 selectedCode를 읽어, 변경 시 apiClient.getConstellation(code) 호출
// null이면 카드 안 그림
export function ConstellationDetail(): JSX.Element | null;
```

### `src/components/TimeSlider.tsx`
```typescript
interface TimeSliderProps { sunset: string; sunrise: string; astroEnd: string; astroStart: string; }
// 슬라이더 이동 → store.setInput({ time: ... })
```

### `src/components/Toast.tsx`
```typescript
// store.errorMessage가 truthy면 표시. 5초 setTimeout + X 버튼
export function Toast(): JSX.Element | null;
```

### `src/App.tsx`
```typescript
export function App(): JSX.Element {
  useObserve(); // 모든 입력 변경에 자동 호출 와이어링
  // <Header /> <Controls /> <Layout> <SkyMap /> <InfoPanel /> <Top3Panel /> </Layout>
  // <ConstellationDetail /> <TimeSlider /> <Toast />
}
```

---

## 메서드 카운트 요약

| 영역 | 모듈/컴포넌트 수 | 공개 메서드/함수 수 (approx) |
|---|---|---|
| Backend Astronomy (Unit 1) | 6 | 8 |
| Backend Services (Unit 2) | 6 | 12 |
| Backend Routers + Models | 4 | 3 + Pydantic 모델 |
| Frontend Components | 9 | 9 (export 컴포넌트) |
| Frontend Hooks/Store/Client/Types | 5 | 6 + 타입 |
| **Total** | **~30** | **~40** |
