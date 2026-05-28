# Domain Entities — Unit 3 `frontend-ui`

> SPEC § 7과 1:1 매핑되는 TypeScript interfaces (Pydantic 모델 미러링) + 내부 store/UI 타입.

---

## 1. SPEC § 7 미러 (`frontend/src/types/api.ts`)

### 1.1 Request

```typescript
export interface ObserveRequest {
  latitude: number;        // -90 ~ +90
  longitude: number;       // -180 ~ +180
  datetime_utc: string;    // ISO 8601 with "Z"
  bortle_class: number;    // 1 ~ 9
}
```

### 1.2 Response — Star

```typescript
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

export interface StarPoint {
  hip: number;
  alt: number;
  az: number;
}

export interface LinePairWithCoords {
  from: StarPoint;     // BE의 `from_` alias로 JSON `from` 매핑됨
  to: StarPoint;
}
```

### 1.3 Response — Constellation

```typescript
export interface ConstellationOut {
  code: string;
  name_ko: string;
  score: number;                            // 0~10
  visible_star_count: number;
  total_star_count: number;
  avg_altitude: number;
  line_pairs_with_coords: LinePairWithCoords[];
}
```

### 1.4 Response — Sun & Moon

```typescript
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
```

### 1.5 Response — Top-level

```typescript
export interface ObserveResponse {
  visible_stars: VisibleStar[];
  constellations: ConstellationOut[];
  top3: string[];
  sun: SunInfo;
  moon: MoonInfo;
  limiting_magnitude: number;
}
```

### 1.6 Locations

```typescript
export interface Location {
  key: string;
  name: string;
  lat: number;
  lon: number;
  default_bortle: number;
}
```

### 1.7 Constellation Detail

```typescript
export interface ConstellationStarSummary {
  hip: number;
  proper: string | null;
  bayer: string | null;
  mag: number;
}

export interface ConstellationDetail {
  code: string;
  name_ko: string;
  name_en: string;
  name_la: string;
  myth: string;
  stars: ConstellationStarSummary[];
}
```

---

## 2. 내부 Store 타입 (`frontend/src/store.ts`)

```typescript
export interface InputState {
  locationKey: string | null;     // null = 직접 입력
  latitude: number;
  longitude: number;
  date: string;                   // 'YYYY-MM-DD' (KST)
  time: string;                   // 'HH:MM' (KST)
  bortle: number;                 // 1~9
}

export interface AppState {
  // form input
  input: InputState;

  // server data
  lastResponse: ObserveResponse | null;
  locations: Location[];

  // UI state
  selectedCode: string | null;
  isLoading: boolean;
  errorMessage: string | null;

  // actions
  setInput(patch: Partial<InputState>): void;
  setLocation(loc: Location): void;
  setLocations(list: Location[]): void;
  setResponse(r: ObserveResponse): void;
  selectConstellation(code: string | null): void;  // toggle
  setError(msg: string | null): void;
  setLoading(b: boolean): void;
  dismissError(): void;
}
```

---

## 3. 컴포넌트 Props 인터페이스

```typescript
// Header
export interface HeaderProps {
  locationName: string;
  dateTimeText: string;
}

// Controls (no props — store 직접 사용)
// SkyMap
export interface SkyMapProps {
  data: ObserveResponse | null;
  highlightCode: string | null;
  onSelect: (code: string) => void;
  size?: number;
}

// InfoPanel
export interface InfoPanelProps {
  sun: SunInfo;
  moon: MoonInfo;
}

// Top3Panel
export interface Top3PanelProps {
  top3: string[];
  constellations: ConstellationOut[];
  onSelect: (code: string) => void;
  highlightCode: string | null;
}

// ConstellationDetail (no props — store 직접 사용)

// TimeSlider
export interface TimeSliderProps {
  sun: SunInfo;
}

// Toast (no props — store 직접 사용)
```

---

## 4. ApiError 타입

```typescript
export class ApiError extends Error {
  status: number;
  detail?: string;
  constructor(status: number, detail?: string) {
    super(detail ?? `HTTP ${status}`);
    this.status = status;
    this.detail = detail;
  }
}
```

---

## 5. 매핑 검증 (Pydantic ↔ TypeScript)

| Pydantic | TypeScript | 비고 |
|---|---|---|
| `Optional[str]` | `string \| null` | ✓ |
| `Optional[datetime]` | `string \| null` | ISO 8601 with offset |
| `list[X]` | `X[]` | ✓ |
| `from_: StarPoint = Field(alias="from")` | `from: StarPoint` | JSON 키 일치 ✓ |
| `int` | `number` | TS는 number만 |
| `float` | `number` | ✓ |
| Pydantic `model_dump_json()` 출력 | TS `JSON.parse` 입력 | 1:1 |

---

## 6. ESLint / TypeScript 정책

- `strict: true` — null 체크 강제
- `noImplicitAny: true`
- `verbatimModuleSyntax: true` — `import type`
- React 18+ JSX runtime
