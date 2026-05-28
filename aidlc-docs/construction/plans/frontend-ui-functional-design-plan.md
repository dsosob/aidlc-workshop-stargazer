# Functional Design Plan — Unit 3 `frontend-ui`

> Application Design에서 13개 컴포넌트 + Zustand store + useObserve hook + apiClient + types를 결정.
> 본 단계에서는 컴포넌트별 props/state, SVG 좌표 변환식, 시간 슬라이더 UX, 에러 토스트 라이프사이클을 명시.

## 산출물 체크리스트
- [x] `business-logic-model.md` — Zustand store actions, useObserve 디바운스 흐름, SVG 좌표 변환, 시간 슬라이더, fetch 래퍼, 토스트 라이프사이클
- [x] `business-rules.md` — 입력 검증, 디바운스 정책, 다크 테마 일관성, 모바일 브레이크포인트
- [x] `domain-entities.md` — TypeScript 타입 (SPEC § 7 mirror), 내부 State 인터페이스
- [x] `frontend-components.md` — 13개 컴포넌트 props/state, 사용자 흐름, API 통합 지점

## 모호점 해결 (질문 불요)

| 모호점 | 결정 | 근거 |
|---|---|---|
| 디바운스 라이브러리 | 직접 구현 (`setTimeout` cleanup) | 의존성 최소화 (NFR-7) |
| 별자리 클릭 시 상세 fetch 위치 | `ConstellationDetail` 컴포넌트의 useEffect (selectedCode 변화 감지) | services.md § 5 결정 |
| TimeSlider 트랙 강조 | 천문 박명 종료~시작 구간을 다른 색 (CSS gradient) | SPEC § 8 mockup 부합 |
| 토스트 자동 dismiss 시간 | 5초 (US-9.1 AC) | SPEC § FR-9 |
| 한국어 에러 메시지 | "관측 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." | US-9.1 AC 그대로 |
| 초기 입력 기본값 | 위치=서울 강남, 날짜=오늘, 시간=현재, Bortle=8(강남 기본) | SPEC § FR-1 |
| TimeSlider 사용 시점 | sun.sunset과 sun.sunrise가 모두 not null일 때만 활성 | NFR Design 견고성 |
| ConstellationDetail 닫기 | X 버튼 + 다른 별자리 클릭 + 같은 별자리 재클릭 toggle | UX 일관성 |
| 데이터 갱신 중 깜빡임 방지 | 로딩 중에도 lastResponse를 유지 (US-8.1, US-9.1) | FR-9 명시 |
| Vite proxy vs 직접 호출 | 직접 호출 (`http://localhost:8000`) — CORS 이미 처리됨 | Unit 2 CORS 이미 설정 |
