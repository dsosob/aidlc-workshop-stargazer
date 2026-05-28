# Domain Entities — Unit 2 `backend-api`

> Pydantic v2 모델 (HTTP 경계) + 내부 dataclass.
> 응답 스키마는 SPEC § 7을 1:1 미러링.

---

## 1. Pydantic v2 — HTTP 요청/응답 모델

### 1.1 Request

```python
# models/request.py
from datetime import datetime
from pydantic import BaseModel, Field


class ObserveRequest(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    datetime_utc: datetime
    bortle_class: int = Field(..., ge=1, le=9)
```

### 1.2 Response — VisibleStar

```python
# models/response.py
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
```

### 1.3 Response — Constellation

```python
class StarPoint(BaseModel):
    hip: int
    alt: float
    az: float


class LinePairWithCoords(BaseModel):
    # SPEC § 7 응답 키는 `from`인데 Python 예약어이므로 alias 사용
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
```

### 1.4 Response — Sun & Moon

```python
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
```

### 1.5 Response — Top-level

```python
class ObserveResponse(BaseModel):
    visible_stars: list[VisibleStar]
    constellations: list[ConstellationOut]
    top3: list[str]
    sun: SunInfo
    moon: MoonInfo
    limiting_magnitude: float
```

### 1.6 Locations

```python
class Location(BaseModel):
    key: str
    name: str
    lat: float
    lon: float
    default_bortle: int
```

### 1.7 Constellation Detail

```python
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
```

---

## 2. 내부 Dataclass (Service 레이어)

```python
# services/_types.py 또는 각 서비스 모듈 내부
from dataclasses import dataclass
from typing import List


@dataclass(frozen=True)
class ConstellationVisibility:
    code: str
    name_ko: str
    visible_stars: list[dict]      # 단순 dict: {hip, ra, dec, mag, proper, con, alt, az}
    total_stars: int
    avg_altitude: float
    line_pairs_with_coords: list[dict]  # {"from": {hip,alt,az}, "to": {...}}


@dataclass(frozen=True)
class VisibilityResult:
    stars: list[dict]              # 모든 가시 별 (응답 visible_stars로 직접 매핑)
    constellations: list[ConstellationVisibility]
    limiting_magnitude: float


@dataclass(frozen=True)
class ScoredConstellation:
    code: str
    score: float                   # 0~10 스케일 (UI 표시용)
    visibility_pct: float
    altitude_score: float
    star_count_score: float
```

> Pydantic 대신 dataclass를 쓰는 이유: 서비스 레이어 내부 객체는 HTTP 직렬화가 불필요하고, dataclass가 더 가벼움. Pydantic은 HTTP 경계에서만 사용.

---

## 3. SPEC § 7 응답 스키마 ↔ Pydantic 모델 매핑 검증

| SPEC § 7 키 | Pydantic 필드 | 비고 |
|---|---|---|
| `visible_stars[]` | `ObserveResponse.visible_stars: list[VisibleStar]` | ✓ |
| `visible_stars[].hip` | `VisibleStar.hip: int` | ✓ |
| `visible_stars[].proper` | `VisibleStar.proper: Optional[str]` | null 허용 ✓ |
| `constellations[].score` | `ConstellationOut.score: float` | ✓ (0~10 스케일) |
| `constellations[].line_pairs_with_coords[].from` | `LinePairWithCoords.from_` (alias `from`) | Python 예약어 회피 ✓ |
| `constellations[].line_pairs_with_coords[].from.hip` | `StarPoint.hip` | ✓ |
| `top3` | `ObserveResponse.top3: list[str]` | ✓ |
| `sun.sunset` | `SunInfo.sunset: Optional[datetime]` | None 허용 (극지) ✓ |
| `moon.phase` | `MoonInfo.phase: float` | ✓ |
| `moon.emoji` | `MoonInfo.emoji: str` | UTF-8 그대로 ✓ |
| `limiting_magnitude` | `ObserveResponse.limiting_magnitude: float` | ✓ |

> **검증 완료**: SPEC § 7의 모든 키가 Pydantic 모델로 1:1 매핑됨.

---

## 4. 데이터베이스 / 영속화

본 unit은 영속화 데이터베이스 없음. 모든 상태는:
- **In-memory**: `DataLoader` 인스턴스 (singleton, 시작 시 1회)
- **Stateless**: 서비스 클래스들은 read-only state만 보유

→ 별도 DB schema 정의 불필요.

---

## 5. Frontend Components

본 unit은 백엔드 API. 프론트엔드 컴포넌트는 Unit 3에서 정의.

다만 **TypeScript 타입 미러링**(`frontend/src/types/api.ts`)은 위 Pydantic 모델과 1:1 동기화되어야 함:

| Pydantic | TypeScript |
|---|---|
| `ObserveRequest` | `interface ObserveRequest { latitude: number; ... }` |
| `ObserveResponse` | `interface ObserveResponse { visible_stars: VisibleStar[]; ... }` |
| `LinePairWithCoords.from_` (alias `from`) | `interface LinePairWithCoords { from: StarPoint; to: StarPoint }` |
| `Optional[X]` | `X \| null` |
| `Optional[datetime]` | `string \| null` (ISO 8601) |

→ Unit 3 Functional Design에서 `frontend-components.md`로 명시.
