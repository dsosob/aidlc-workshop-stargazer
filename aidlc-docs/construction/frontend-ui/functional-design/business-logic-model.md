# Business Logic Model — Unit 3 `frontend-ui`

> 사용자 입력 → store → API → 화면 갱신 흐름 + SVG 좌표 변환 + 시간 슬라이더 + 토스트 라이프사이클의 의사코드.

---

## 1. 전역 상태 흐름 (Zustand Store)

### 1.1 Store 형태

```typescript
interface InputState {
  locationKey: string | null;          // null = "직접 입력"
  latitude: number;
  longitude: number;
  date: string;                        // 'YYYY-MM-DD' (KST)
  time: string;                        // 'HH:MM' (KST)
  bortle: number;                      // 1~9
}

interface AppState {
  // form
  input: InputState;

  // last good response (FR-9: 화면 유지)
  lastResponse: ObserveResponse | null;
  locations: Location[];

  // selection
  selectedCode: string | null;

  // UX state
  isLoading: boolean;
  errorMessage: string | null;

  // actions
  setInput(patch: Partial<InputState>): void;
  setLocation(loc: Location): void;
  setDateTime(date: string, time: string): void;
  setBortle(b: number): void;
  setResponse(r: ObserveResponse): void;
  setLocations(list: Location[]): void;
  selectConstellation(code: string | null): void;
  setError(msg: string | null): void;
  setLoading(b: boolean): void;
  dismissError(): void;
}
```

### 1.2 입력 변경 → API 호출 흐름

```
[Controls / TimeSlider / Bortle slider]
        │
        ▼
store.setInput({...patch})
        │
        ▼ (subscribe trigger)
[useObserve hook]
        │
        │ 1) 직전 timeout cancel
        │ 2) setTimeout(300ms)
        │     └─ buildRequest(input)
        │     └─ apiClient.observe(req)
        │            ├─ success → store.setResponse(res); store.setError(null); store.setLoading(false)
        │            └─ failure → store.setError(message); store.setLoading(false)
        │                          (lastResponse 유지 — FR-9)
        ▼
[Components rerender]
  - SkyMap         ← lastResponse.constellations / visible_stars
  - InfoPanel      ← lastResponse.sun, lastResponse.moon
  - Top3Panel      ← lastResponse.top3 + constellations
  - TimeSlider     ← lastResponse.sun.sunset/sunrise
  - Toast          ← errorMessage
```

### 1.3 별자리 선택 흐름 (US-6.1)

```
[SkyMap.onSelect(code) | Top3Panel.onSelect(code)]
        │
        ▼
store.selectConstellation(code)
        │ (toggle: 같은 code 재선택 시 null로 reset)
        ▼
[ConstellationDetail (useEffect on selectedCode)]
  - selectedCode = null → null 렌더 (카드 숨김)
  - selectedCode 변경 → apiClient.getConstellation(code) → 로컬 state.detail 업데이트
        │
        ▼ (사용자 X 버튼 클릭)
store.selectConstellation(null) → 카드 숨김
```

---

## 2. useObserve Hook (디바운스 + API 호출)

```typescript
const DEBOUNCE_MS = 300;

export function useObserve(): void {
  const input = useStore(s => s.input);
  const setResponse = useStore(s => s.setResponse);
  const setError = useStore(s => s.setError);
  const setLoading = useStore(s => s.setLoading);

  useEffect(() => {
    const dt_utc = buildIsoUTC(input.date, input.time);  // KST → UTC ISO 8601 Z
    const req: ObserveRequest = {
      latitude: input.latitude,
      longitude: input.longitude,
      datetime_utc: dt_utc,
      bortle_class: input.bortle,
    };

    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await apiClient.observe(req);
        setResponse(res);
        setError(null);
      } catch (err: any) {
        setError("관측 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(t);   // cleanup: 직전 timeout cancel
  }, [input.latitude, input.longitude, input.date, input.time, input.bortle]);
}
```

### 2.1 KST → UTC 변환 헬퍼

```typescript
function buildIsoUTC(date: string, time: string): string {
  // 사용자 입력은 KST 기준 → UTC ISO 8601 (Z)
  // "2026-06-06" + "21:30" → JS Date with timezone +9 → toISOString
  const local = new Date(`${date}T${time}:00+09:00`);
  return local.toISOString();   // "2026-06-06T12:30:00.000Z"
}
```

---

## 3. apiClient (fetch 래퍼)

```typescript
const BASE_URL = import.meta.env.VITE_API_BASE ?? 'http://localhost:8000';

class ApiError extends Error {
  status: number;
  detail?: string;
  constructor(status: number, detail?: string, message?: string) {
    super(message ?? `HTTP ${status}`);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${BASE_URL}${path}`, init);
  if (!r.ok) {
    let detail: string | undefined;
    try { detail = (await r.json()).detail; } catch { /* ignore */ }
    throw new ApiError(r.status, detail);
  }
  return await r.json() as T;
}

export const apiClient = {
  observe(req: ObserveRequest): Promise<ObserveResponse> {
    return request('/api/observe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
  },
  listLocations(): Promise<Location[]> {
    return request('/api/locations');
  },
  getConstellation(code: string): Promise<ConstellationDetail> {
    return request(`/api/constellations/${encodeURIComponent(code)}`);
  },
};
```

---

## 4. SVG 좌표 변환 (SPEC § FR-5, US-5.1)

원형 돔(반구 투영) → 2D SVG 좌표:

```typescript
// SkyMap.tsx 내부 헬퍼
export function altAzToXY(
  altDeg: number,
  azDeg: number,
  radius: number,      // 돔의 반지름 (px)
  centerX: number,
  centerY: number,
): { x: number; y: number } {
  // 지평선(alt=0)이 가장자리, 천정(alt=90)이 중심
  const r = ((90 - altDeg) / 90) * radius;
  const azRad = (azDeg * Math.PI) / 180;
  return {
    x: centerX + r * Math.sin(azRad),
    y: centerY - r * Math.cos(azRad),   // SVG y축 반전 (북=위)
  };
}
```

### 4.1 별 점 크기 (SPEC § FR-5)

```typescript
function magToRadius(mag: number): number {
  if (mag <= 1) return 5;       // 매우 밝은 별
  if (mag <= 3) return 3;
  return 1.5;                    // mag <= 6.5
}
```

### 4.2 SVG 렌더링 흐름

```
<svg viewBox="0 0 600 600">
  <!-- 배경 원 (다크) -->
  <circle cx={CX} cy={CY} r={R} fill="#0f172a" stroke="rgba(255,255,255,0.2)" />
  <!-- 고도 보조선 30°, 60° -->
  <circle cx={CX} cy={CY} r={R * 60/90} fill="none" stroke="rgba(255,255,255,0.1)" />
  <circle cx={CX} cy={CY} r={R * 30/90} fill="none" stroke="rgba(255,255,255,0.1)" />
  <!-- 방위 마커 N/E/S/W -->
  <text x={CX}     y={CY - R - 8} textAnchor="middle" fill="...">N</text>
  ...
  <!-- 별 점들 -->
  {data.visible_stars.map(s => {
    const {x, y} = altAzToXY(s.alt, s.az, R, CX, CY);
    return <circle key={s.hip} cx={x} cy={y} r={magToRadius(s.mag)} fill="#fff" />;
  })}
  <!-- 별자리 선 -->
  {data.constellations.flatMap(c =>
    c.line_pairs_with_coords.map((lp, i) => {
      const a = altAzToXY(lp.from.alt, lp.from.az, R, CX, CY);
      const b = altAzToXY(lp.to.alt, lp.to.az, R, CX, CY);
      const isHi = c.code === highlightCode;
      return <line key={`${c.code}-${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                   stroke={isHi ? "#fbbf24" : "rgba(255,255,255,0.3)"} strokeWidth={isHi ? 2 : 1}
                   onClick={() => onSelect(c.code)} cursor="pointer" />;
    }),
  )}
  <!-- 별자리 한국어 라벨 (별자리 visible stars의 평균 위치) -->
  {data.constellations.map(c => {
    const xs = c.line_pairs_with_coords.flatMap(lp => [lp.from, lp.to]);
    if (xs.length === 0) return null;
    const avgAlt = xs.reduce((s, p) => s + p.alt, 0) / xs.length;
    const avgAz  = xs.reduce((s, p) => s + p.az,  0) / xs.length;
    const {x, y} = altAzToXY(avgAlt, avgAz, R, CX, CY);
    return <text key={c.code} x={x} y={y} fontSize={12}
                 fill="rgba(255,255,255,0.7)" textAnchor="middle"
                 onClick={() => onSelect(c.code)} cursor="pointer">
             {c.name_ko}
           </text>;
  })}
</svg>
```

---

## 5. TimeSlider (US-7.1)

### 5.1 슬라이더 범위

- 최소값 = `sun.sunset` (KST)
- 최대값 = `sun.sunrise` (다음날 KST)
- 천문 박명 구간(`astronomical_twilight_end` ~ `astronomical_twilight_start`)을 트랙에 강조

### 5.2 슬라이더 ↔ store.input.time 동기화

```typescript
function TimeSlider({ sunset, sunrise, astroEnd, astroStart }: Props) {
  const setInput = useStore(s => s.setInput);
  const time = useStore(s => s.input.time);
  const date = useStore(s => s.input.date);

  // 모든 props는 ISO 문자열. 슬라이더 값은 분(minute) 단위.
  const sunsetMin = toMinutesSinceEpoch(sunset);
  const sunriseMin = toMinutesSinceEpoch(sunrise);
  const currentMin = toMinutesSinceEpoch(`${date}T${time}:00+09:00`);

  function handleChange(newMin: number) {
    const newDate = fromMinutesSinceEpoch(newMin);  // KST 기준 'YYYY-MM-DD' + 'HH:MM'
    setInput({ date: newDate.date, time: newDate.time });
  }

  // CSS gradient로 박명 구간 강조
  const trackGradient = buildGradient(sunsetMin, sunriseMin, astroEnd, astroStart);
  return <input type="range" min={sunsetMin} max={sunriseMin} value={currentMin}
                onChange={e => handleChange(+e.target.value)} style={{ background: trackGradient }} />;
}
```

### 5.3 비활성 조건

```
if (sunset === null || sunrise === null) {
  // 극지/극일 — 슬라이더 비활성, 메시지 "관측 가능 시간 없음"
}
```

---

## 6. Toast 라이프사이클 (US-9.1)

```typescript
function Toast() {
  const errorMessage = useStore(s => s.errorMessage);
  const dismiss = useStore(s => s.dismissError);

  useEffect(() => {
    if (errorMessage === null) return;
    const t = setTimeout(dismiss, 5000);   // 5초 자동 dismiss
    return () => clearTimeout(t);
  }, [errorMessage]);

  if (errorMessage === null) return null;
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-red-600 text-white px-4 py-2 rounded shadow-lg flex items-center gap-3">
      <span>{errorMessage}</span>
      <button onClick={dismiss} aria-label="닫기">✕</button>
    </div>
  );
}
```

---

## 7. App 레이아웃 (mockup 기반)

```
+--- Header ------------------------------------------+
| 🌟 StarGazer    📍 서울 강남구  🕐 21:30           |
+-----------------------------------------------------+
| [위치 ▼] [날짜] [시간] [광공해 ━●━ Bortle 7]      |  ← Controls
| [TimeSlider ━━━━━●━━━━━━━━━━━━━]                  |  ← TimeSlider
+-------------------------+---------------------------+
|                         | 🌙 오늘 밤 관측 정보       |
|     🌌 SkyMap           | (InfoPanel)               |
|   (원형 SVG)            +---------------------------+
|                         | ⭐ 베스트 별자리 Top 3     |
|                         | (Top3Panel)               |
+-------------------------+---------------------------+
| 별자리 상세 (선택 시)                                 |  ← ConstellationDetail
+-----------------------------------------------------+
                                    [Toast (에러)]
```

- 모바일(<= 640px): SkyMap, InfoPanel, Top3Panel을 세로 배치 (Tailwind `md:flex-row`)

---

## 8. 데이터 흐름 통합 다이어그램

```
[User]
  ↓ click city dropdown / type lat/lon / drag Bortle slider / move TimeSlider
[Controls / TimeSlider / Bortle]
  ↓ store.setInput(...)
[Zustand store]
  ↓ subscribe trigger
[useObserve hook]
  ↓ debounce 300ms
[apiClient.observe(req)]
  ↓ HTTP POST
[Backend Unit 2]
  ↓ JSON response
[useObserve]
  ↓ store.setResponse(res)
[Components rerender]
  - SkyMap         (constellations, visible_stars)
  - InfoPanel      (sun, moon)
  - Top3Panel      (top3, constellations)
  - TimeSlider     (sun.sunset, sun.sunrise — 범위만 갱신)

[User clicks constellation]
  ↓ store.selectConstellation(code)
[ConstellationDetail useEffect]
  ↓ apiClient.getConstellation(code)
  ↓ local state.detail
[Detail card render]
```

---

## 9. 컴포넌트 마운트 순서

```
1. App mount
2. useEffect: apiClient.listLocations() → store.setLocations(list)
3. useObserve mount → 첫 입력값으로 즉시 호출 (debounce 후)
4. 첫 응답 → 모든 패널 렌더
```

`/api/locations`는 한 번만 호출 (도시 목록은 정적).

---

## 10. 성능 / NFR-1 분담

| 단계 | 시간 |
|---|---|
| 디바운스 대기 | 300 ms (의도된 지연) |
| 네트워크 (localhost) | < 5 ms |
| Backend `/observe` | ~25 ms |
| React 리렌더 (SVG ~242 별 + 88 라인) | < 100 ms |
| **합계 (사용자 인지)** | **~430 ms** |

NFR-1 "맵 갱신 ≤ 1초" 충분히 달성.
