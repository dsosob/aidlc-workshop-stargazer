# Unit of Work Story Map — StarGazer

> 15개 사용자 스토리를 3개 Unit에 매핑.
> 각 스토리는 1+개 Unit에서 구현되며, **모든 스토리가 빠짐없이 매핑**되어야 함.

---

## 1. 스토리 → Unit 매핑 행렬

| Story | Title | Priority | U1 astronomy | U2 api | U3 ui |
|---|---|---|---|---|---|
| US-1.1 | 사전 정의 도시 선택 | P0 | — | ✓ (LocationProvider) | ✓ (Controls) |
| US-1.2 | 위경도 직접 입력 | P0 | — | (검증) | ✓ (Controls) |
| US-1.3 | 날짜·시간 선택 | P0 | — | (검증) | ✓ (Controls) |
| US-1.4 | Bortle 슬라이더 | P0 | — | ✓ (VisibilityService bortle 매핑) | ✓ (Controls) |
| US-2.1 | 정확한 천문 계산 | P0 | ✓ ★ | (사용) | — |
| US-3.1 | 광공해 필터링 | P2 | (사용) | ✓ (VisibilityService) | (시각 결과만) |
| US-3.2 | 지평선 위 별만 | P0 | (사용) | ✓ (VisibilityService) | — |
| US-4.1 | Top 3 별자리 | P1 | — | ✓ (RecommendationService) | ✓ (Top3Panel) |
| US-5.1 | 원형 돔 SVG 맵 | P0 | (사용) | (좌표 제공) | ✓ ★ (SkyMap) |
| US-6.1 | 별자리 클릭 상세 | P3 | — | ✓ (ConstellationProvider) | ✓ (ConstellationDetail) |
| US-7.1 | 시간 슬라이더 | P4 | (사용) | (재호출 시 갱신) | ✓ (TimeSlider) |
| US-8.1 | 자동 갱신 (디바운스) | P0 | — | — | ✓ (useObserve) |
| US-9.1 | 에러 토스트 + 화면 유지 | P0 | — | (HTTP 상태) | ✓ (Toast, store error) |
| US-10.1 | SPEC § 7 API 준수 | P0 | — | ✓ ★ (Routers + Models) | ✓ (types + apiClient) |
| US-INFO.1 | 관측 정보 패널 | P1 | ✓ (twilight + moon) | ✓ (Orchestrator 응답) | ✓ (InfoPanel) |

★ = 해당 Unit이 그 스토리의 **주된 구현 책임**을 가짐

**검증**: 15/15 스토리가 빠짐없이 1+개 Unit에 매핑됨 ✓

---

## 2. Unit별 스토리 요약

### U1 backend-astronomy
| Story | 책임 모듈 |
|---|---|
| **US-2.1 (★)** | julian, sidereal, coordinates, sun, twilight, moon (전체 6개) |
| US-INFO.1 (부분) | twilight (일몰/박명) + moon (위상) |

다른 스토리들은 Unit 1을 **간접적으로** 사용 (Unit 2에서 import).

### U2 backend-api
| Story | 책임 모듈 |
|---|---|
| US-1.1 | services/locations.py + routers/locations.py |
| US-1.2, US-1.3 | models/request.py (Pydantic 검증) |
| US-1.4 | services/visibility.py (bortle_to_limiting_mag) |
| **US-3.1 (★)** | services/visibility.py |
| **US-3.2 (★)** | services/visibility.py |
| **US-4.1 (★)** | services/recommendation.py |
| US-5.1 (좌표 제공) | services/visibility.py (alt/az 계산 후 line_pairs_with_coords) |
| **US-6.1 (★)** | services/constellations.py + routers/constellations.py |
| US-7.1 (재호출) | (변경 없음, /api/observe 재호출만) |
| **US-10.1 (★)** | routers/* + models/* + main.py |
| US-INFO.1 | services/observation.py (Orchestrator) |

### U3 frontend-ui
| Story | 책임 컴포넌트 |
|---|---|
| **US-1.1, 1.2, 1.3, 1.4 (★)** | Controls.tsx |
| US-3.1 (시각) | SkyMap.tsx (별 개수 시각화) |
| US-4.1 (★ UI) | Top3Panel.tsx |
| **US-5.1 (★)** | SkyMap.tsx |
| **US-6.1 (★ UI)** | ConstellationDetail.tsx + SkyMap 클릭 핸들러 |
| **US-7.1 (★)** | TimeSlider.tsx + store.input.time |
| **US-8.1 (★)** | hooks/useObserve.ts |
| **US-9.1 (★)** | Toast.tsx + store.errorMessage |
| US-10.1 (FE) | api/client.ts + types/api.ts |
| **US-INFO.1 (★ UI)** | InfoPanel.tsx |

---

## 3. AC ↔ 검증 시나리오 ↔ Unit 매핑

SPEC § 12의 6개 검증 시나리오를 어느 Unit이 검증하는지 명시:

| § 12 # | 시나리오 | 검증 책임 Unit | 테스트 파일 |
|---|---|---|---|
| 1 | 서울 6/6 21:30 KST Bortle 7 → 큰곰자리 북 60° | **U2** (통합 테스트) | `backend/tests/test_api.py::test_seoul_june_top3_includes_uma` |
| 2 | Bortle 1→9 → 별 개수 ~9000 → ~200 | **U2** | `test_api.py::test_bortle_filtering_monotonic` |
| 3 | 일몰 ≈ 19:48 KST | **U1 + U2** (U1 단위 + U2 통합) | `test_twilight.py::test_seoul_june_sunset` + `test_api.py::test_sun_info_seoul_june` |
| 4 | 천문 박명 종료 ≈ 21:28 KST | **U1 + U2** | `test_twilight.py::test_astro_twilight_end` + `test_api.py` |
| 5 | 보름달 → illumination ≈ 100% | **U1** | `test_moon.py::test_full_moon_illumination` |
| 6 | 6월 서울에서 오리온자리 미포함 | **U2** | `test_api.py::test_seoul_june_no_orion` |

> Unit 3는 자동화 테스트 없음(Q9=B). 시나리오 시연(브라우저)은 Build and Test 단계의 수동 검증 항목.

---

## 4. 페르소나 ↔ Unit 매핑

각 페르소나의 핵심 가치가 어느 Unit에서 오는지:

| 페르소나 | 가장 중요한 Unit | 이유 |
|---|---|---|
| **P1 민지** (일반인) | U3 | 모바일 한국어 UI가 핵심 — 입력 컨트롤, 돔 맵, 토스트, 정보 패널 |
| **P2 준영** (동호인) | U1 + U2 | 좌표 ±1° 정확성, 박명 ±5분, Top 3 점수의 신뢰성 |
| **P3 수아** (여행자) | U3 (입력 토글) + U2 (응답 속도 ≤500ms) | 위치/날짜 빠른 비교 + 디바운스 자동 갱신 |

---

## 5. Construction Phase 진행 시 권장 순서

Unit 의존성과 페르소나 가치를 종합한 권장 작업 순서:

```
1. Unit 1 backend-astronomy
   ├─ Functional Design: SPEC § 4 알고리즘 의사코드 검증
   ├─ NFR Requirements: 정확도, 단위 테스트 기준값
   ├─ NFR Design: 부동소수점 정밀도, math.radians 일관성
   └─ Code Generation: 6 모듈 + 6 테스트 파일
       └─ ✅ Gate: 모든 단위 테스트 통과 (특히 SPEC § 12-3,4,5)

2. Unit 2 backend-api
   ├─ Functional Design: VisibilityService/RecommendationService/Orchestrator 흐름
   ├─ NFR Requirements: ≤500ms, 메모리 1회 로드, CORS
   ├─ NFR Design: DataLoader 싱글톤, 응답 직렬화 최적화
   └─ Code Generation: 12 모듈 + 통합 테스트
       └─ ✅ Gate: SPEC § 12 6개 시나리오 통합 테스트 모두 통과
       └─ ✅ Gate: uvicorn 기동 후 curl로 응답 확인

3. Unit 3 frontend-ui
   ├─ Functional Design: 컴포넌트 트리, SVG 좌표 변환, 시간 슬라이더 UX
   ├─ NFR Requirements: 모바일 375px+, 접근성, 다크 테마
   ├─ NFR Design: Zustand 패턴, 디바운스, 토스트 라이프사이클
   └─ Code Generation: 13+ 컴포넌트 + 설정 파일
       └─ ✅ Gate: TypeScript 컴파일 통과 + Vite dev 서버 기동
       └─ ✅ Gate: 브라우저에서 SPEC § 12 시나리오 수동 시연

4. Build and Test (전체)
   └─ 통합 빌드/테스트 명령 문서화
   └─ 시연 워크플로우 정리
```

---

## 6. 매핑 검증 체크리스트

- [x] 모든 15개 스토리가 1+개 Unit에 매핑됨
- [x] 각 스토리의 ★(주된 책임) Unit이 정확히 1개 (또는 명시적으로 분산)
- [x] SPEC § 12 검증 시나리오 6개 모두 자동 또는 수동 검증 책임자가 명시됨
- [x] 3개 페르소나의 핵심 가치가 적어도 1+개 Unit에서 다뤄짐
- [x] Unit 간 의존이 단방향 (U1 → U2 → U3) 유지됨
- [x] Construction Phase 진행 순서가 의존성과 일치함
