# Services — StarGazer Application Design

> 백엔드 서비스 레이어의 **orchestration 패턴과 호출 흐름**을 정의.
> 컴포넌트 단위 책임은 [`components.md`](./components.md), 메서드 시그니처는 [`component-methods.md`](./component-methods.md) 참조.

---

## 1. 서비스 인스턴스화 (DI)

`backend/main.py`의 `create_app()`이 서버 시작 시 1회만 실행되며, 다음 순서로 객체 그래프를 만든다:

```
1. data_loader = DataLoader(stars_path, constellations_path)
       └── load CSV/JSON into pd.DataFrame and dict (NFR-3)

2. visibility = VisibilityService(data=data_loader)

3. recommendation = RecommendationService()
       └── stateless, 의존성 없음

4. orchestrator = ObservationOrchestrator(
       data=data_loader,
       visibility=visibility,
       recommendation=recommendation,
   )

5. location_provider = LocationProvider()  # static
6. constellation_provider = ConstellationProvider(data=data_loader)

7. FastAPI app에 routers 등록
       └── routers/observe.py     uses orchestrator
       └── routers/locations.py   uses location_provider
       └── routers/constellations.py uses constellation_provider
```

FastAPI의 `Depends()`로 위 인스턴스를 주입.

---

## 2. `/api/observe` Orchestration Flow

가장 복잡한 엔드포인트. 다음 시퀀스로 동작:

```
POST /api/observe
        │
        ▼
[ObserveRouter]
  └─ Pydantic ObserveRequest 검증
        │
        ▼
[ObservationOrchestrator.observe(req)]
  │
  │   ── Step 1: 가시성 계산 ──────────────────────
  │
  ├─→ visibility_service.compute(lat, lon, dt_utc, bortle)
  │     │
  │     ├─→ astronomy.julian_date(dt_utc)
  │     ├─→ astronomy.lst_hours(jd, lon)
  │     ├─→ data.get_stars()  → DataFrame
  │     ├─→ for each row: astronomy.equatorial_to_horizontal(...)
  │     ├─→ filter: alt > 0 AND mag <= bortle_to_limiting_mag(bortle)
  │     ├─→ group by 'con', filter ≥2 visible per constellation
  │     ├─→ for each constellation: build ConstellationVisibility
  │     │     (visible_stars, total_stars, avg_altitude,
  │     │      line_pairs_with_coords ← stars.csv hip 조인)
  │     └─→ return VisibilityResult{stars, constellations, limiting_magnitude}
  │
  │   ── Step 2: 점수 계산 + Top 3 ─────────────────
  │
  ├─→ scored = recommendation.score_constellations(visibility)
  ├─→ top3 = recommendation.top3(scored)
  │
  │   ── Step 3: 태양/박명 ──────────────────────
  │
  ├─→ sun_dict = astronomy.compute_twilight_times(
  │              date_local=dt_utc.astimezone(KST).date(),
  │              latitude_deg=lat,
  │              longitude_deg=lon,
  │              tz_offset_hours=9)
  │
  │   ── Step 4: 달 위상 ────────────────────────
  │
  ├─→ moon = astronomy.moon_phase(jd)
  │
  │   ── Step 5: 응답 조립 ───────────────────────
  │
  └─→ return ObserveResponse(
          visible_stars=...,
          constellations=[...with scores...],
          top3=top3,
          sun=SunInfo(**sun_dict),
          moon=MoonInfo(**moon),
          limiting_magnitude=visibility.limiting_magnitude,
      )
```

### Orchestration 원칙
- **순차 실행**: NFR-1(≤500ms) 충족 가능 — 별 8920개 단순 벡터화 연산
- **단일 책임**: Orchestrator는 호출만, 계산은 각 서비스가
- **에러 전파**: 서비스 내부 예외는 그대로 위로 던짐. Router에서 HTTPException(500) 매핑
- **불변 입력**: 모든 서비스는 입력 객체를 변경하지 않음 (FastAPI 워커 안전)

---

## 3. `/api/locations` Flow

```
GET /api/locations
        │
        ▼
[LocationsRouter]
  └─→ location_provider.list_locations() → list[Location]
  └─→ FastAPI 자동 직렬화
```

`LocationProvider`는 SPEC § FR-1 표를 정적 리스트로 보유. 비즈니스 로직 없음.

---

## 4. `/api/constellations/{code}` Flow

```
GET /api/constellations/UMa
        │
        ▼
[ConstellationsRouter]
  └─→ provider.get(code='UMa')
        │
        ├─→ data.get_constellations()['UMa'] (없으면 None → 404)
        ├─→ data.get_stars()[con == 'UMa'] sorted by mag asc
        │     → list of ConstellationStarSummary(hip, proper, bayer, mag)
        └─→ return ConstellationDetail(...)
```

---

## 5. Frontend Service Coordination (UI 측)

프론트엔드는 백엔드처럼 다층 서비스를 두지 않고, **Zustand store + useObserve hook**으로 단순화.

```
사용자 입력 (Controls / TimeSlider / Bortle 슬라이더)
        │
        ▼
store.setInput({...patch})
        │
        ▼
useObserve hook (subscribed to store.input)
  ├─→ debounce 300ms
  ├─→ apiClient.observe(req)
  │     └─ POST /api/observe → ObserveResponse
  ├─→ store.setResponse(res) on success
  └─→ store.setError(message) on failure
        │
        ▼
React 컴포넌트들이 store 읽어서 자동 리렌더
  ├─ SkyMap        ← lastResponse.constellations + visible_stars
  ├─ InfoPanel     ← lastResponse.sun + moon
  ├─ Top3Panel     ← lastResponse.top3 + constellations
  ├─ TimeSlider    ← lastResponse.sun.sunset/sunrise
  └─ Toast         ← errorMessage

별자리 클릭 (SkyMap or Top3Panel)
        │
        ▼
store.selectConstellation(code)
        │
        ▼
ConstellationDetail useEffect on selectedCode
  └─→ apiClient.getConstellation(code) → ConstellationDetail
  └─→ 로컬 컴포넌트 state로 보관 (전역 store 오염 방지)
```

### Frontend Coordination 원칙
- **단방향 데이터 흐름**: 입력 → store → API → store → UI
- **에러 시 lastResponse 유지**: store에 마지막 정상 응답 보관 → 에러 시 화면 비지 않음 (FR-9)
- **상세 fetch는 컴포넌트 로컬 state**: 짧은 수명 + 재마운트 시 재조회

---

## 6. 서비스 ↔ 스토리 매핑

| Service | 1차 매핑 스토리 | 비고 |
|---|---|---|
| AstronomyEngine | US-2.1 | cross-cutting, 모든 서비스가 사용 |
| DataLoader | US-3.1, US-5.1, US-6.1 | 모든 응답의 데이터 소스 |
| VisibilityService | US-3.1, US-3.2 | 광공해/지평선 필터링 |
| RecommendationService | US-4.1 | Top 3 |
| ObservationOrchestrator | US-10.1, US-INFO.1 | 응답 조립 + 태양/달 |
| LocationProvider | US-1.1 | 도시 8곳 |
| ConstellationProvider | US-6.1 | 별자리 상세 |

---

## 7. 트랜잭션 / 동시성

- 단일 사용자, 단일 워커 가정 (NFR-6: localhost only, 인증 없음)
- 모든 서비스는 stateless 또는 read-only state(DataLoader 메모리)
- 동시 요청 안전 (Pandas DataFrame은 read-only로 사용)
- 캐시 없음 — 매 요청마다 LST/Alt-Az 재계산 (8920 별 벡터화 ~수십 ms 예상)

---

## 8. 성능 예산 (NFR-1: ≤500ms)

| 단계 | 예상 소요 |
|---|---|
| Pydantic 검증 | < 1 ms |
| LST 계산 (1회) | < 1 ms |
| Alt/Az 벡터화 (8920 별) | ~10~30 ms |
| 가시성 필터링 | ~5 ms |
| 별자리 그룹핑 + 조인 | ~10 ms |
| 점수 계산 (≤88개) | < 1 ms |
| 박명 계산 (4회) | < 5 ms |
| 달 위상 | < 1 ms |
| 응답 직렬화 (JSON) | ~20~50 ms |
| **합계** | **~50~100 ms (목표 500ms 내 충분)** |

→ Functional Design 단계에서 실제 측정값으로 갱신 예정.
