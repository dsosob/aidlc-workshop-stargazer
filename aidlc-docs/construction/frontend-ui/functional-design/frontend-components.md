# Frontend Components — Unit 3 `frontend-ui`

> 13개 컴포넌트 + Zustand store + useObserve hook + apiClient의 사용자 흐름·상태·API 통합 지점.

---

## 1. 컴포넌트 트리

```
<App>
  ├── <Header />
  ├── <Controls />
  ├── <TimeSlider />
  ├── <main>
  │     ├── <SkyMap />
  │     └── <aside>
  │           ├── <InfoPanel />
  │           └── <Top3Panel />
  ├── <ConstellationDetail />     (조건부)
  └── <Toast />                   (조건부)
```

**App.tsx**가:
- 마운트 시 `apiClient.listLocations()` 호출 → `store.setLocations`
- `useObserve()` 훅 호출 → 입력 변경마다 자동 재호출
- 자식 컴포넌트 배치

---

## 2. 컴포넌트별 명세

### 2.1 `App.tsx`

| 항목 | 내용 |
|---|---|
| Props | 없음 |
| State | 없음 (store 사용) |
| useEffect | `apiClient.listLocations().then(store.setLocations)` (1회) |
| Hook | `useObserve()` |
| 사용자 흐름 | 페이지 진입 → 도시 목록 로드 → 첫 입력값으로 /observe 호출 → 모든 패널 렌더 |

### 2.2 `<Header />`

| 항목 | 내용 |
|---|---|
| Props | 없음 (store 직접 사용) |
| 표시 | 🌟 StarGazer + 📍 위치명 + 🕐 KST 시각 |
| 시각 포맷 | `Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Seoul' })` |

### 2.3 `<Controls />` (US-1.1, 1.2, 1.3, 1.4)

| 항목 | 내용 |
|---|---|
| Props | 없음 (store 사용) |
| 입력 요소 | 도시 select / 위도 input / 경도 input / 날짜 input[date] / 시간 input[time] / Bortle range slider |
| 검증 | 위도/경도 범위 — 위반 시 토스트 + 호출 보류 |
| `data-testid` | `controls-city-select` / `controls-lat-input` / `controls-lon-input` / `controls-date-input` / `controls-time-input` / `controls-bortle-slider` |
| 도시 선택 동작 | `store.setInput({ locationKey, latitude, longitude, bortle })` |
| 위경도 직접 입력 | `store.setInput({ locationKey: null, latitude/longitude })` |
| Bortle 옆 표시 | `Bortle 7 (교외/도시 경계) — 한계 등급 4.0` (lastResponse.limiting_magnitude 사용) |

### 2.4 `<SkyMap />` (US-3.2, 5.1, 6.1)

| 항목 | 내용 |
|---|---|
| Props | `data: ObserveResponse \| null`, `highlightCode: string \| null`, `onSelect: (code: string) => void`, `size?: number` |
| 렌더 | SVG `<circle>` 배경 + 동심원 가이드(30°/60°) + N/E/S/W 마커 + 별 점들 + 별자리 선/라벨 |
| 좌표 변환 | `altAzToXY(alt, az, R, CX, CY)` 헬퍼 |
| 크기 차등 | `magToRadius(mag)` — 5px/3px/1.5px |
| 클릭 | 별자리 선/라벨 클릭 시 `onSelect(code)` |
| 강조 | `highlightCode === code`이면 노란색 + 굵은 선 |
| `data-testid` | `sky-map-svg`, `sky-map-constellation-{code}` |
| 접근성 | `<title>` + `role="img"` + 별자리 클릭 요소에 `tabIndex={0}` + `onKeyDown` |

### 2.5 `<InfoPanel />` (US-INFO.1)

| 항목 | 내용 |
|---|---|
| Props | `sun: SunInfo`, `moon: MoonInfo` |
| 표시 | 일몰 / 시민박명 / 천문박명 종료(관측 시작) / 천문박명 시작(관측 종료) / 달 이모지+이름+illumination% |
| Null 처리 | 박명 None → "—" 표시 |
| 시간 포맷 | `19:48` (HH:MM, KST) |
| 데이터 변환 | ISO 8601 string → `Date` → `toLocaleTimeString('ko-KR', { ... })` |
| `data-testid` | `info-panel-sunset`, `info-panel-astro-end`, `info-panel-moon` |

### 2.6 `<Top3Panel />` (US-4.1)

| 항목 | 내용 |
|---|---|
| Props | `top3: string[]`, `constellations: ConstellationOut[]`, `onSelect: (code) => void`, `highlightCode: string \| null` |
| 렌더 | 3개 카드 (큰곰자리 9.2, 사자자리 8.7, ...) |
| 클릭 | `onSelect(code)` → store.selectConstellation |
| `data-testid` | `top3-card-{rank}` (rank=1,2,3) |

### 2.7 `<ConstellationDetail />` (US-6.1)

| 항목 | 내용 |
|---|---|
| Props | 없음 (store) |
| Local state | `detail: ConstellationDetail \| null`, `loadingDetail: boolean` |
| useEffect | `selectedCode` 변경 시 `apiClient.getConstellation(code)` → setDetail |
| 표시 | 이름(한/라/약어), 평균 위치 (lastResponse.constellations에서), 소속 별 목록(mag 정렬), 신화 텍스트 |
| 닫기 | X 버튼 → `store.selectConstellation(null)` |
| `data-testid` | `constellation-detail-card`, `constellation-detail-close-btn` |

### 2.8 `<TimeSlider />` (US-7.1)

| 항목 | 내용 |
|---|---|
| Props | `sun: SunInfo` |
| Range | `sun.sunset` ~ `sun.sunrise` (분 단위로 변환) |
| 비활성 | `sunset === null \|\| sunrise === null` (극지) |
| 트랙 강조 | 천문 박명 종료~시작 구간 색상 다르게 (CSS gradient) |
| 옆 표시 | 현재 슬라이더 시각 (`'06/07 02:35'`) |
| 변경 | `store.setInput({ date, time })` (KST) |
| `data-testid` | `time-slider` |

### 2.9 `<Toast />` (US-9.1)

| 항목 | 내용 |
|---|---|
| Props | 없음 (store) |
| 표시 조건 | `errorMessage !== null` |
| 위치 | 화면 상단 중앙 fixed |
| 자동 dismiss | 5초 후 (`useEffect` + setTimeout) |
| 닫기 버튼 | X (`store.dismissError`) |
| 색 | 빨간 배경 + 흰 텍스트 |
| `data-testid` | `toast`, `toast-close-btn` |

### 2.10 `useObserve()` hook

| 항목 | 내용 |
|---|---|
| 위치 | `frontend/src/hooks/useObserve.ts` |
| 트리거 | `input.{latitude,longitude,date,time,bortle}` 변경 |
| 디바운스 | 300 ms |
| 호출 | `apiClient.observe(req)` |
| 성공 | `store.setResponse + setError(null) + setLoading(false)` |
| 실패 | `store.setError(message) + setLoading(false)` (lastResponse 유지) |
| Cleanup | 직전 timeout cancel → race condition 방지 |

### 2.11 `apiClient`

| 항목 | 내용 |
|---|---|
| 위치 | `frontend/src/api/client.ts` |
| BASE_URL | `import.meta.env.VITE_API_BASE ?? 'http://localhost:8000'` |
| 메서드 | `observe(req)` / `listLocations()` / `getConstellation(code)` |
| 에러 | `ApiError` 클래스 (status, detail) throw |

### 2.12 Zustand `useStore`

| 항목 | 내용 |
|---|---|
| 위치 | `frontend/src/store.ts` |
| 초기값 | `DEFAULT_INPUT` (서울 강남, 오늘, 현재 시각, Bortle 8) |
| Selector 패턴 | `useStore(s => s.input.latitude)` 등 (불필요 리렌더 방지) |

### 2.13 `<Layout />` (선택, App에 인라인 가능)

| 항목 | 내용 |
|---|---|
| 책임 | 모바일/데스크탑 분기 (Tailwind grid) |
| 클래스 | `flex flex-col md:flex-row gap-4` 등 |

---

## 3. 사용자 흐름 시나리오

### 3.1 페이지 첫 진입

```
1. App mount
2. apiClient.listLocations() → store.setLocations
3. useObserve effect runs (300ms debounce)
4. apiClient.observe(서울강남, 오늘, 현재시각, Bortle 8)
5. store.setResponse → SkyMap/InfoPanel/Top3Panel 렌더
6. TimeSlider 활성화 (sunset/sunrise 값 사용)
```

### 3.2 도시 변경 (서울 강남 → 영월)

```
1. User: select option "영월"
2. Controls: store.setInput({locationKey: 'yeongwol', lat: 37.184, lon: 128.462, bortle: 3})
3. useObserve effect (input 변경 감지) — 300ms 후 호출
4. /api/observe (영월, Bortle 3) → 별 개수 ~5000+ (시골)
5. 모든 패널 갱신 (top3 변경 가능)
```

### 3.3 별자리 클릭 → 상세

```
1. User: SkyMap의 큰곰자리 라벨 클릭
2. SkyMap.onSelect('UMa') → store.selectConstellation('UMa')
3. ConstellationDetail useEffect → apiClient.getConstellation('UMa')
4. 카드 표시: 이름, 신화, 별 목록 (mag 정렬)
5. User: X 버튼 클릭 → store.selectConstellation(null) → 카드 숨김
```

### 3.4 TimeSlider 이동 (관측 새벽 시뮬레이션)

```
1. User: TimeSlider 드래그 → 02:30 KST
2. handleChange: store.setInput({ date: '2026-06-07', time: '02:30' })
3. useObserve effect — 300ms 후 호출 (Q-E=B 이동 중 디바운스)
4. /api/observe (다음날 02:30 KST) → SkyMap 별 위치 변경 (일주 운동)
5. InfoPanel/Top3Panel은 sunset/sunrise/달 위상 영향 없음 (같은 일자)
```

### 3.5 백엔드 미가동 → 에러 토스트 (US-9.1)

```
1. User: Bortle 슬라이더 변경
2. useObserve: apiClient.observe() → fetch 실패 (TypeError)
3. catch → store.setError("관측 정보를 불러오지 못했습니다...")
4. Toast 등장 (5초 후 자동 dismiss)
5. lastResponse 그대로 유지 → SkyMap 등 패널은 변경 없음
```

---

## 4. API 통합 지점

| 컴포넌트/훅 | 호출 | 시점 |
|---|---|---|
| `App` | `GET /api/locations` | mount 1회 |
| `useObserve` | `POST /api/observe` | input 변경 + 300ms |
| `ConstellationDetail` | `GET /api/constellations/{code}` | selectedCode 변경 |

---

## 5. Form Validation 규칙

| 입력 | 규칙 | 위반 처리 |
|---|---|---|
| 위도 | -90 ~ +90 | 토스트 + API 호출 안 함 |
| 경도 | -180 ~ +180 | 토스트 + API 호출 안 함 |
| 날짜 | 미래/과거 무관, valid date | 브라우저 기본 (input[type=date]) |
| 시간 | HH:MM | 브라우저 기본 (input[type=time]) |
| Bortle | 1 ~ 9 정수 | range slider min/max로 자동 |

---

## 6. 자동화 친화 (`data-testid`)

모든 인터랙티브 요소에 `data-testid` 부여 (안정적, 변경 적은 의미 명):

```
controls-city-select
controls-lat-input
controls-lon-input
controls-date-input
controls-time-input
controls-bortle-slider
sky-map-svg
sky-map-constellation-{code}
info-panel-sunset
info-panel-astro-end
info-panel-moon
top3-card-{rank}
constellation-detail-card
constellation-detail-close-btn
time-slider
toast
toast-close-btn
```

---

## 7. 컴포넌트 ↔ 스토리 매핑 (재확인)

| 컴포넌트 | Stories |
|---|---|
| Header | (배경) |
| Controls | US-1.1, US-1.2, US-1.3, US-1.4 |
| SkyMap | US-3.2, US-5.1, US-6.1 (클릭) |
| InfoPanel | US-INFO.1 |
| Top3Panel | US-4.1 |
| ConstellationDetail | US-6.1 |
| TimeSlider | US-7.1 |
| Toast | US-9.1 |
| useObserve | US-8.1, US-9.1 |
| apiClient | US-10.1 |
| types/api.ts | US-10.1 |
