# Functional Design Plan — Unit 2 `backend-api`

> Application Design에서 VisibilityService, RecommendationService, ObservationOrchestrator의 책임이 정의됨.
> 본 단계는 비즈니스 로직 의사코드, 도메인 엔티티(Pydantic), 비즈니스 규칙(SPEC § 5 Bortle 매핑·점수 공식·가시성 규칙)을 명시.

## 산출물 체크리스트
- [x] `business-logic-model.md` — Visibility/Recommendation/Orchestrator 의사코드, NumPy 벡터화 전략
- [x] `business-rules.md` — Bortle→mag, 점수 공식, ≥2 visible 규칙, NFR-3 메모리 로딩, CORS
- [x] `domain-entities.md` — Pydantic v2 요청/응답 모델, 내부 dataclass

## 모호점 해결 (SPEC 기반 결정 — 질문 불요)

| 모호점 | 결정 | 근거 |
|---|---|---|
| `altitude_score` 커브 형태 | **삼각형 (30°~80° 사이 1.0, 0°에서 0, 90°에서 0)** — 30° 이하 선형 증가, 80° 이상 선형 감소 | SPEC § FR-4 "30°~80° 사이 최고, 정규화 0~1" 그대로 |
| `avg_altitude` 계산 | **별자리 내 visible stars의 산술 평균** | SPEC § 7 응답 `avg_altitude` 필드에 부합. 점수 계산에도 동일 사용 |
| 별자리 중심 좌표 (라벨용) | **visible stars의 alt/az 산술 평균** | line_pairs_with_coords와 일관 |
| `total_star_count` | **별자리에 속한 stars.csv의 모든 행 (지평 위 여부와 무관)** | SPEC § FR-4 "보이는 별 개수 / 전체 별 개수" → 분모는 별자리의 전체 별 |
| `bortle_class=8` 도시(서울)에서 한계 등급 | **3.5** | SPEC § 5 표 그대로 |
| 잘못된 `bortle_class=10` 입력 | **422 Pydantic ValidationError** | NFR-2: 입력 검증은 Pydantic 책임 |
| stars.csv `proper`가 빈 문자열 | **null로 응답에 변환** | TS `string \| null` 미러 |
| CORS origins | `http://localhost:5173` (FE Vite dev), `http://127.0.0.1:5173` | NFR-7 정책, US-10.1 AC |
