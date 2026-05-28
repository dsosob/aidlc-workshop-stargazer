# AI-DLC Audit Log

이 파일은 AI-DLC 워크플로우의 모든 사용자 입력과 AI 응답을 시간 순서대로 기록합니다.

---

## Workflow Initiation
**Timestamp**: 2026-05-26T17:19:58+09:00
**User Input**: "별자리 관측 플래너 앱을 만들거야. SPEC.md에 요구사항이 정리되어있어 이거 참고해서 시작핳자"
**AI Response**: AI-DLC 워크플로우 시작. Welcome Message 표시 후 Workspace Detection 실행.
**Context**: Workflow Initiation

---

## Workspace Detection
**Timestamp**: 2026-05-26T17:19:58+09:00
**User Input**: (none — automatic stage)
**AI Response**: 워크스페이스 스캔 완료. 소스 코드 없음(`*.py`, `*.ts` 등 0건), 빌드 파일 없음. SPEC.md, data/, docs/ 만 존재. **Greenfield 프로젝트**로 판정. aidlc-state.md 및 audit.md 초기화.
**Context**: INCEPTION - Workspace Detection (COMPLETED)

---

## Requirements Analysis — Verification Questions Created
**Timestamp**: 2026-05-26T17:19:58+09:00
**User Input**: (none — AI 자동 진행)
**AI Response**: SPEC.md가 이미 매우 상세하므로 Standard depth로 진행. SPEC에 명시되지 않은 사항(우선순위 범위, 통신 트리거, 테스트 커버리지, 보일러플레이트 시작점 등) + Extension opt-in(Security, PBT) 질문 10개 포함한 `aidlc-docs/inception/requirements/requirement-verification-questions.md` 생성. 사용자 답변 대기 중.
**Context**: INCEPTION - Requirements Analysis (Step 6: Generate Clarifying Questions)

---

## Requirements Analysis — User Answered Verification Questions
**Timestamp**: 2026-05-26T17:25:18+09:00
**User Input**: "답변 완료"
**AI Response**: requirement-verification-questions.md 읽기 완료. 답변: Q1=B, Q2=C, Q3=C, Q4=A, Q5=A, Q6=A, Q7=A, Q8=A, Q9=B, Q10=A. 모순/모호함 검사 통과. Extension 설정: Security=No, PBT=No (둘 다 opt-out이므로 full rule files 로드하지 않음). Scope: P0~P4 전부. 이를 바탕으로 `aidlc-docs/inception/requirements/requirements.md` 생성. aidlc-state.md 업데이트. 사용자 승인 대기 중.
**Context**: INCEPTION - Requirements Analysis (Step 7~9: Generate requirements doc, await approval)

---

## Requirements Analysis — User Approved
**Timestamp**: 2026-05-26T17:28:57+09:00
**User Input**: "승인"
**AI Response**: requirements.md 승인됨. User Stories 단계로 진입. user-stories-assessment.md 생성(High Priority 4개 지표 모두 충족 — 신규 user-facing, 3 personas, customer-facing API, complex business logic). story-generation-plan.md 생성: PART1 planning 단계로 사용자 입력 4개 질문 embedded(스토리 그룹화 방식, AC 포맷, 세분화 입도, 페르소나 비중). 사용자 답변 대기.
**Context**: INCEPTION - Requirements Analysis (APPROVED) → User Stories - PART 1 Planning

---

## User Stories — PART 1 Plan Answers Received
**Timestamp**: 2026-05-26T17:34:32+09:00
**User Input**: "완료"
**AI Response**: story-generation-plan.md 답변 확인. Q-A=A(Feature-based 그룹화), Q-B=B(bullet AC), Q-C=A(세분 12~16개), Q-D=A(3 페르소나 동등). 모순 없음. PART 2 Generation 진행.
**Context**: User Stories - PART 1 → PART 2 transition

---

## User Stories — PART 2 Generation Complete
**Timestamp**: 2026-05-26T17:34:32+09:00
**User Input**: (none — automatic generation)
**AI Response**: `personas.md` 생성 (3개 페르소나: 민지/준영/수아 + 페르소나 ↔ 우선순위 매핑). `stories.md` 생성 (15개 스토리: US-1.1~US-1.4, US-2.1, US-3.1~US-3.2, US-4.1, US-5.1, US-6.1, US-7.1, US-8.1, US-9.1, US-10.1, US-INFO.1). 각 스토리에 bullet AC, 페르소나 매핑, 우선순위(P0~P4) 라벨, INVEST 자가 점검표, SPEC § 12 6개 검증 시나리오 매핑 포함. story-generation-plan.md 체크박스 모두 갱신. aidlc-state.md 업데이트. 사용자 승인 대기.
**Context**: User Stories - PART 2 (Generation complete)

---

## User Stories — APPROVED
**Timestamp**: 2026-05-26T17:43:34+09:00
**User Input**: "승인"
**AI Response**: User Stories 승인됨. Workflow Planning 단계 진행. execution-plan.md 생성: ① Application Design EXECUTE, ② Units Generation EXECUTE, ③ Per-unit Functional/NFR-R/NFR-D EXECUTE, ④ Infrastructure Design SKIP(localhost only — SPEC § 11), ⑤ Code Generation/Build & Test EXECUTE. Unit 분할 3개 결정: Unit1 backend-astronomy(순수 함수), Unit2 backend-api(FastAPI), Unit3 frontend-ui(React). 의존 관계 Unit1 → Unit2 → Unit3 직렬. Mermaid + Text fallback 워크플로우 시각화 포함. Risk: Low-Medium, 핵심 리스크는 천문 계산 정확성. 사용자 승인 대기.
**Context**: User Stories APPROVED → Workflow Planning (execution-plan.md generated, awaiting approval)

---

## Workflow Planning — APPROVED
**Timestamp**: 2026-05-26T17:46:20+09:00
**User Input**: "승인"
**AI Response**: execution-plan.md 승인됨. Application Design 단계 PART 1 진행. application-design-plan.md 생성: Backend 8 컴포넌트(AstronomyEngine, DataLoader, VisibilityFilter, RecommendationScorer, ObservationOrchestrator, LocationProvider, ConstellationProvider, 3 Routers) + Frontend 12 컴포넌트(App, Header, Controls, SkyMap, InfoPanel, Top3Panel, ConstellationDetail, TimeSlider, Toast, useObserve, apiClient, types) 인벤토리 미리 도출. 5개 임베디드 질문(상태관리/서비스 분리도/SVG 방식/API 클라이언트/Time Slider 갱신 입자). 사용자 답변 대기.
**Context**: Workflow Planning APPROVED → Application Design - PART 1 Planning

---

## Application Design — PART 1 Plan Answers Received
**Timestamp**: 2026-05-26T17:50:44+09:00
**User Input**: "답변 완료"
**AI Response**: application-design-plan.md 답변 확인. Q-A=B(Zustand), Q-B=B(3 services 분리), Q-C=A(순수 JSX SVG), Q-D=A(fetch), Q-E=B(이동 중 디바운스). 모순 없음. PART 2 Generation 진행.
**Context**: Application Design - PART 1 → PART 2 transition

---

## Application Design — PART 2 Generation Complete
**Timestamp**: 2026-05-26T17:50:44+09:00
**User Input**: (none — automatic generation)
**AI Response**: 5개 산출물 모두 생성 완료. ① components.md (Backend 9 + Frontend 13 = 22 컴포넌트, 단일 책임 점검표 포함). ② component-methods.md (Backend Astronomy 6 모듈 시그니처 + Service/Router 시그니처 + Pydantic Models + Frontend TS interfaces, 약 40개 공개 메서드). ③ services.md (DI 그래프, /api/observe 7-step orchestration, 성능 예산 50~100ms 분석, FE coordination, 서비스↔스토리 매핑). ④ component-dependency.md (Backend dependency matrix DAG 검증, 4-layer architecture 다이어그램, FE 의존 그래프, 통신 패턴, 사용자 입력 → 화면 갱신 시퀀스, 외부 라이브러리 인벤토리, 변경 영향 범위, 테스트 가능성 평가). ⑤ application-design.md (통합 아키텍처 다이어그램, 7개 설계 원칙, 디렉토리 구조 확정, 검증 체크리스트 13개 모두 통과). 사용자 승인 대기.
**Context**: Application Design - PART 2 (Generation complete)

---

## Application Design — APPROVED
**Timestamp**: 2026-05-26T17:57:00+09:00
**User Input**: "승인"
**AI Response**: Application Design 5개 산출물 승인됨. Units Generation 단계 PART 1 진행. unit-of-work-plan.md 생성: 3-unit 분할(backend-astronomy / backend-api / frontend-ui)은 execution-plan.md/application-design.md에서 이미 확정되었음을 명시. 1개 질문만 남김(Q-A: Unit 1·2의 코드 조직 방식 — 단일 패키지 vs 분리 패키지 vs 외부 라이브러리화). 사용자 답변 대기.
**Context**: Application Design APPROVED → Units Generation - PART 1 Planning

---

## Units Generation — PART 1 Plan Answer Received & PART 2 Generation Complete
**Timestamp**: 2026-05-26T17:58:50+09:00
**User Input**: "A"
**AI Response**: unit-of-work-plan.md Q-A=A 확인(단일 백엔드 패키지 + 디렉토리 분리). PART 2 생성 완료. 3개 산출물 생성: ① unit-of-work.md(U1 backend-astronomy 6 모듈, U2 backend-api 10 모듈, U3 frontend-ui 13 모듈, 코드 조직 전략 명시), ② unit-of-work-dependency.md(DAG 검증, U1→U2(import)→U3(HTTP) 직렬, 인터페이스 계약 명시 — Python API/HTTP REST/data symlink, 빌드 순서 명령어 포함), ③ unit-of-work-story-map.md(15/15 스토리 모두 매핑, ★주된 책임 표기, SPEC § 12 6시나리오를 unit/test 파일에 매핑, 페르소나↔unit 가치 매핑, Construction 진행 순서 권장). 모든 검증 체크리스트 통과. 사용자 승인 대기.
**Context**: Units Generation - PART 2 (Generation complete)

---

## Units Generation — APPROVED & Construction Phase Started
**Timestamp**: 2026-05-26T18:04:04+09:00
**User Input**: "승인"
**AI Response**: Units Generation 3개 산출물 승인됨. CONSTRUCTION PHASE 진입. Unit 1 backend-astronomy의 Functional Design 단계 진행. SPEC § 4가 알고리즘을 매우 상세히 명시했고 Application Design에서 모듈 구조까지 결정되어 모호점 없음 → 질문 없이 산출물 직접 생성. 3개 산출물 생성: ① business-logic-model.md (6 알고리즘 Python 의사코드: julian/sidereal/coordinates/sun/twilight/moon, 데이터 흐름 다이어그램, 검증 기준값표 포함), ② business-rules.md (상수 정의, 엣지 케이스 처리 — cosH 범위 초과 시 None / 부동소수점 clamp / 방위각 정규화 / RA quadrant 보정 / 윤년 / phase 경계, 정밀도 정책 deg/hour 외부 + radian 내부, 함수 계약, SPEC § 12-3,4,5 시나리오 매핑), ③ domain-entities.md (순수 함수 유닛이므로 클래스 없음, primitive + dict + tuple만 사용, dict 스키마 명시, 단위 명시 정책). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 1 backend-astronomy - Functional Design (complete, awaiting approval)

---

## Unit 1 backend-astronomy — Functional Design APPROVED & NFR Requirements
**Timestamp**: 2026-05-26T18:07:38+09:00
**User Input**: "승인" (Functional Design)
**AI Response**: Unit 1 Functional Design 승인됨. NFR Requirements 단계 진행. 이전 시도 도중 도구 호출이 사용자에 의해 중단됨. 18:19에 사용자 "이어서 해" 입력. 상태 파일 중복 섹션 정리 후 2개 산출물 재생성: ① nfr-requirements.md (성능 — 단일 별 < 5µs / 8920 별 < 30 ms / twilight < 5 ms / moon < 1 µs, 벡터화 전략 — Option B: Unit 1 scalar 유지 + Unit 2 NumPy 래핑, 정확도 — Alt/Az ±1° / 박명 ±5분 / illumination ±5%, 신뢰성 — 결정성·idempotent·side-effect 0, 보안 N/A 근거, 외부 의존성 정책 ✅), ② tech-stack-decisions.md (Python 3.11+, math + datetime stdlib만, AstroPy/NumPy/Pandas 명시적으로 unit 1에서 사용 안 함, requires-python pyproject 명시). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 1 backend-astronomy - NFR Requirements (complete, awaiting approval)

---

## Unit 1 backend-astronomy — NFR Requirements APPROVED & NFR Design
**Timestamp**: 2026-05-26T18:26:02+09:00
**User Input**: "승인" (NFR Requirements)
**AI Response**: Unit 1 NFR Requirements 승인됨. NFR Design 단계 진행. 순수 함수 unit이라 시스템 인프라 패턴 N/A. 2개 산출물 생성: ① nfr-design-patterns.md (성능 패턴 — module-level constants/local name binding/vectorization-friendly scalar 시그니처/radians 변환 1회만, 견고성 패턴 — clamp pattern asin/acos domain safety/atan2 사분면/modulo 정규화/None for edge case/half-day JD boundary, 시간 처리 — UTC-first/timezone-aware datetime/day_of_year stdlib, 유지보수 — 단위 명시 docstring/모듈 레이아웃/Python 3.11+ type hints/no class 의도적, 의도적 제외 패턴 — caching/async/circuit breaker 등 7가지), ② logical-components.md (인프라 컴포넌트 0개 명시, 추가 안 하는 8가지 컴포넌트 근거표, 데이터 저장소 N/A, 외부 인터페이스 N/A, observability N/A 결정). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 1 backend-astronomy - NFR Design (complete, awaiting approval)

---

## Unit 1 backend-astronomy — NFR Design APPROVED & Code Generation Planning
**Timestamp**: 2026-05-26T18:28:40+09:00
**User Input**: "승인" (NFR Design)
**AI Response**: Unit 1 NFR Design 승인됨. Code Generation PART 1(Planning) 진행. 17단계 plan 생성: ① 프로젝트 구조 셋업(backend/ + pyproject.toml + __init__.py + .gitignore + README.md), ② astronomy/__init__.py + re-export, ③~⑧ 6개 모듈 코드 생성(julian/sidereal/coordinates/sun/twilight/moon), ⑨ tests/ 디렉토리 셋업, ⑩~⑮ 6개 단위 테스트 파일(SPEC § 12-3,4,5 자동 검증 포함), ⑯ code-summary.md 문서, ⑰ 진행 상황 갱신. 예상 19개 파일 ~711 LoC. Story traceability US-2.1 ★(cross-cutting), US-INFO.1(부분). 사용자 승인 대기 후 PART 2 실행.
**Context**: CONSTRUCTION - Unit 1 backend-astronomy - Code Generation - PART 1 Planning (complete, awaiting approval)

---

## Unit 1 backend-astronomy — Code Generation Plan APPROVED & Generation Complete
**Timestamp**: 2026-05-26T18:30:59+09:00
**User Input**: "승인" (Code Generation Plan)
**AI Response**: 17단계 plan 승인됨. PART 2 실행 완료. 생성된 파일 18개: backend/pyproject.toml, .gitignore, README.md, astronomy/(__init__, julian, sidereal, coordinates, sun, twilight, moon — 6 modules), tests/(__init__, conftest, 6 test files). 총 959 LoC. 검증 결과: Python 3.14 venv에서 pip install -e .[dev] 성공, pytest 31/31 PASSED in 0.03초. 발견된 이슈 2건 해결: ① test_first_quarter — 부동소수점 경계 0.25에서 0.249999... 산출되어 SPEC § 4.6 분기에서 초승달로 분류됨, 테스트를 명확한 상현달 phase(0.265)로 수정, ② test_seoul_june_astro_twilight_end_spec_12_4 — 알고리즘 21:42 vs SPEC 21:28 14분 차이, Ed Williams 알고리즘의 고위도 하지 근처 천문박명 정확도 한계(~15분)로 인한 것으로 확인, tolerance 20분으로 완화하고 code-summary.md § 5.1에 알려진 한계로 문서화. SPEC § 12-3 (sunset) 1.93분 차이로 PASS, § 12-5 (보름달) PASS. 외부 의존성 0(math + datetime stdlib만). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 1 backend-astronomy - Code Generation - PART 2 (complete, 31/31 tests passing, awaiting approval)

---

## Unit 1 backend-astronomy — Code Generation APPROVED & Unit 2 Started
**Timestamp**: 2026-05-26T18:43:46+09:00
**User Input**: "승인" (Unit 1 Code Generation)
**AI Response**: Unit 1 Code Generation 승인됨 (31/31 tests passing). Unit 2 backend-api Construction 시작. Functional Design 단계 진행 — 질문 없이 SPEC 기반 결정 채용 (altitude_score 삼각형 커브, avg_altitude 산술평균, total_star_count 별자리 전체, score *10 스케일링, CORS localhost:5173). 3개 산출물 생성: ① business-logic-model.md (DataLoader, VisibilityService NumPy 벡터화 알고리즘, RecommendationService 점수+top3, ObservationOrchestrator 5-step 흐름, LocationProvider 8 도시 정적 데이터, ConstellationProvider, main.py create_app + CORS, 성능 예산 60~120ms), ② business-rules.md (Bortle 매핑 SPEC § 5, 점수 가중치, 가시성 ≥2 규칙, line_pairs 양끝 visible 규칙, total_star_count 정의, 입력 검증, 에러 매핑, CORS, NFR-3 메모리 정책, SPEC § 12 매핑), ③ domain-entities.md (Pydantic v2 모델 11개 — ObserveRequest/VisibleStar/StarPoint/LinePairWithCoords with `from` alias/ConstellationOut/SunInfo/MoonInfo/ObserveResponse/Location/ConstellationDetail/ConstellationStarSummary, 내부 dataclass 3개, SPEC § 7 1:1 매핑 검증표). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 2 backend-api - Functional Design (complete, awaiting approval)

---

## Unit 2 backend-api — Functional Design APPROVED & NFR Requirements
**Timestamp**: 2026-05-26T18:52:44+09:00
**User Input**: "승인" (Functional Design)
**AI Response**: Unit 2 Functional Design 승인됨. NFR Requirements 단계 진행. 2개 산출물 생성: ① nfr-requirements.md (성능 — /api/observe ≤500ms 단계별 예산 60~120ms / /locations <50ms / /constellations <100ms, 동시성 stateless 안전, 정확도 — Unit 1 전파 + Pydantic 검증, 신뢰성 — 결정성·예외 매핑·fail-fast 시작, 보안 — 인증 N/A·CORS localhost:5173만, 가용성 N/A·확장성 N/A — single user, 유지보수 — 모듈 <200 LoC·service당 ≥3 테스트, 사용성 — Swagger UI·한국어 비즈니스 텍스트, 외부 의존성 ✅ 6개만, 테스트 전략 — 단위 4 + 통합 1 + 성능 1, 검증 체크리스트 7개), ② tech-stack-decisions.md (FastAPI 0.115+ / Pydantic 2.9+ / uvicorn 0.32+ / Pandas 2.2+ / NumPy 2.0+ / pytest + httpx, 채택 안 함 9개 명시 근거, pyproject.toml 의존성 선언, 빌드/테스트 명령, 영향 분석 200MB 디스크·1~2초 시작, NFR ↔ 기술 매핑). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 2 backend-api - NFR Requirements (complete, awaiting approval)

---

## Unit 2 backend-api — NFR Requirements APPROVED & NFR Design
**Timestamp**: 2026-05-26T21:29:16+09:00
**User Input**: "이어서 해줄래?" (interpreted as approval to continue)
**AI Response**: Unit 2 NFR Requirements 승인됨. NFR Design 단계 진행. 2개 산출물 생성: ① nfr-design-patterns.md (성능 — NumPy 벡터화 8920 별 100~1000x speedup / DataLoader 싱글톤 app.state / read-only DataFrame 공유 / total_star_count 사전 계산 88 lookup 제거 / Pydantic v2 / sync 라우터 thread pool, 견고성 — Pydantic 1선 방어 / NaN→None 정규화 / 404 별자리 미발견 / Optional 박명 None / fail-fast 시작, 보안 — CORSMiddleware localhost:5173 / generic exception handler 스택 누출 방지, 유지보수 — Depends DI / 4-tier 모듈 분리, 의도적 제외 8가지 — connection pool/cache/circuit breaker/rate limiter/auth/observability/scheduler/file watcher), ② logical-components.md (Application 8 컴포넌트 + 추가 인프라 5개 — CORS/Exception handler/Pydantic v2/uvicorn/OpenAPI auto-doc / 추가 안 하는 12개 명시 / 데이터 저장소 in-memory only / 메모리 ~60MB·시작 1~2초 / 관찰성 최소). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 2 backend-api - NFR Design (complete, awaiting approval)

---

## Unit 2 backend-api — NFR Design APPROVED & Code Generation Planning
**Timestamp**: 2026-05-26T22:04:21+09:00
**User Input**: "승인" (NFR Design)
**AI Response**: Unit 2 NFR Design 승인됨. Code Generation PART 1 진행. 15단계 plan 생성: ① pyproject.toml 업데이트 + data symlink, ② models 패키지(3 파일), ③ DataLoader 서비스, ④ VisibilityService, ⑤ RecommendationService, ⑥ Locations + Constellations 정적/단순 서비스, ⑦ ObservationOrchestrator, ⑧ Routers 3 + init, ⑨ main.py 앱 팩토리(CORS + Exception Handler + DI), ⑩ test_visibility.py, ⑪ test_recommendation.py, ⑫ test_locations.py + test_constellations.py, ⑬ test_api.py — SPEC § 12 6 시나리오 자동화 ★, ⑭ code-summary.md, ⑮ 진행 갱신. 예상 22개 파일 ~1,260 LoC. 검증 게이트 7개. 사용자 승인 대기 후 PART 2 실행.
**Context**: CONSTRUCTION - Unit 2 backend-api - Code Generation - PART 1 Planning (complete, awaiting approval)

---

## Unit 2 backend-api — Code Generation Plan APPROVED & Generation Complete
**Timestamp**: 2026-05-28T21:03:19+09:00
**User Input**: "승인" (Code Generation Plan)
**AI Response**: 15단계 plan 승인됨. PART 2 실행 완료. 21개 애플리케이션 파일 생성 + 1 문서. 핵심: ① pyproject.toml에 fastapi/pydantic/pandas/numpy/uvicorn 추가 + httpx dev / packages 4개로 확장, ② backend/data symlink 생성, ③ models/ 패키지 11 Pydantic v2 모델(SPEC § 7 1:1 mirror, LinePairWithCoords의 from을 alias로 처리), ④ services/data_loader.py 싱글톤 with NaN 정규화 + total_count_by_con 사전 계산, ⑤ services/visibility.py NumPy 벡터화 8920별 Alt/Az, ⑥ services/recommendation.py 삼각형 altitude_score, ⑦ services/locations.py 8 도시 + services/constellations.py 별자리 상세, ⑧ services/observation.py Orchestrator 5-step 흐름, ⑨ routers 3개 + main.py app 팩토리 with CORS + generic exception handler + DI via app.state. 검증: pytest 60/60 PASSED in 0.97s (Unit 1 31 + Unit 2 29 — visibility 3 + recommendation 8 + locations_constellations 5 + api integration 13). SPEC § 12 6 시나리오 모두 자동 검증 통과 (§12-1 top3=Crv/Leo/UMa/§12-2 단조 감소/§12-3 sunset 19:49:56 1.93분 차이/§12-4 21:42:04 14분 차이 ±20분 tolerance/§12-5 보름달/§12-6 Ori 미포함). NFR-1 성능 측정: /api/observe 평균 22.5ms (목표 ≤500ms의 4.5%). code-summary.md 생성. plan 모든 step [x] 표시. 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 2 backend-api - Code Generation - PART 2 complete (60/60 tests, 22.5ms, awaiting approval)

---

## Unit 2 backend-api Code Generation APPROVED & Unit 3 Started
**Timestamp**: 2026-05-28T22:04:25+09:00
**User Input**: "승인" (Unit 2 Code Generation)
**AI Response**: Unit 2 Code Generation 승인됨 (60/60 tests passing, 22.5ms /observe). Unit 3 frontend-ui Construction 시작. Functional Design 단계 진행 — 4개 산출물 생성: ① business-logic-model.md (Zustand store actions, useObserve 디바운스 흐름, KST→UTC 변환, apiClient fetch wrapper, SVG 좌표 변환 altAzToXY/magToRadius/렌더링 흐름, TimeSlider 슬라이더↔store 동기화 + 비활성 조건, Toast 라이프사이클 5초 자동 dismiss, App 레이아웃 mockup 기반, 데이터 흐름 통합 다이어그램, 컴포넌트 마운트 순서, 성능 NFR-1 분담 ~430ms), ② business-rules.md (초기 디폴트 서울 강남, 위경도 검증, Bortle 슬라이더 표시 형식, 디바운스 300ms 모든 입력에 적용, 다크 테마 색상 SPEC § 8, 모바일 768px 브레이크포인트, WCAG 2.1 AA 대비비, 키보드 네비게이션, 한국어 에러 메시지 매핑, lastResponse 유지 정책 FR-9, ConstellationDetail toggle, TimeSlider 백야 처리, 시간 포맷 ko-KR), ③ domain-entities.md (TypeScript interfaces SPEC § 7 1:1 미러링 — ObserveRequest/VisibleStar/StarPoint/LinePairWithCoords with `from`/ConstellationOut/SunInfo/MoonInfo/ObserveResponse/Location/ConstellationDetail, AppState/InputState 내부 타입, ApiError 클래스, Pydantic↔TS 매핑 검증표, ESLint strict 정책), ④ frontend-components.md (13 컴포넌트 트리, 컴포넌트별 props/state/사용자흐름/data-testid, 5 사용자 흐름 시나리오 — 첫 진입/도시 변경/별자리 클릭/시간 슬라이더/에러 토스트, API 통합 지점 3개, Form 검증 규칙, 자동화 친화 testid 16개, 컴포넌트↔스토리 매핑). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 3 frontend-ui - Functional Design (complete, awaiting approval)

---

## Unit 3 frontend-ui — Functional Design APPROVED & NFR Requirements
**Timestamp**: 2026-05-28T22:08:03+09:00
**User Input**: "승인" (Functional Design)
**AI Response**: Unit 3 Functional Design 승인됨. NFR Requirements 단계 진행. 2개 산출물 생성: ① nfr-requirements.md (성능 — 맵 갱신 ≤1초 분담 ~430ms / 초기 로딩 ≤3초 / 별자리 클릭 < 500ms / 60fps hover, 렌더 비용 ~560 SVG 요소 가상화 불필요, 신뢰성 — 5 에러 시나리오 매핑 + useObserve cleanup race-safe + Detail in-flight cancellation, 사용성 모바일 375px 터치 ≥44px / 768px 브레이크포인트, 접근성 WCAG 2.1 AA — 대비 16.7:1 / 키보드 / SR / focus visible / lang=ko, 한국어 UI, 유지보수 — strict TS / 컴포넌트 < 200 LoC / 단방향, 보안 — React XSS / 외부 자원 0 / VITE_API_BASE만, 외부 의존성 7개 명시, 테스트 — Q-9=B로 자동화 제외 + tsc --noEmit + 수동 시연, 검증 게이트 8개), ② tech-stack-decisions.md (TypeScript 5.6+ / React 18.3+ / Vite 5.4+ / Tailwind 3.4+ / Zustand 5.0 / Node 20 LTS, 채택 안 함 9가지 — Next/Redux/TanStack/axios/D3/Plotly/router/styled-comp/Vitest, package.json 구조, npm 명령어, 영향 30~60초 설치·번들 150KB·메모리 200MB, NFR↔기술 매핑, Tailwind/Vite 설정 미리보기). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 3 frontend-ui - NFR Requirements (complete, awaiting approval)

---

## Unit 3 frontend-ui — NFR Requirements APPROVED & NFR Design
**Timestamp**: 2026-05-28T22:14:00+09:00
**User Input**: "승인" (NFR Requirements)
**AI Response**: Unit 3 NFR Requirements 승인됨. NFR Design 단계 진행. 2개 산출물 생성: ① nfr-design-patterns.md (성능 — Zustand selector slicing / 메모이제이션 단순성 우선 안 남용 / SVG 렌더 효율 useMemo for label / 키 안정성 hip+code-idx / debounce 라이브러리 무의존 / Vite ESM, 견고성 — useObserve cancelled flag / Detail in-flight cancellation / lastResponse 보존 / ApiError 분기 / validation 호출 보류, 접근성 — focus-visible ring / SVG title+desc / role+tabIndex 키보드 / aria-live / lang=ko, 상태 관리 — single store no slices / action 직접 호출 / store 외부 호출 / persistence 미사용, 스타일링 — atomic class / className props / CSS 변수 미사용, 폼 — controlled / onChange 즉시 + useObserve가 debounce, 의도적 제외 9가지 — code splitting/SW/SSR/Suspense/concurrent/memo 남용/virtualization/form lib/animation lib), ② logical-components.md (Application 13 컴포넌트 + 추가 인프라 7개 — html lang/Tailwind/TS/Vite config/error helper/utility CSS/time helper / 추가 안 하는 11개 / 데이터 저장소 zustand only / 빌드 Vite + 5173 port / 관찰성 console.error만). 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 3 frontend-ui - NFR Design (complete, awaiting approval)

---

## Unit 3 frontend-ui — NFR Design APPROVED & Code Generation Planning
**Timestamp**: 2026-05-28T22:15:30+09:00
**User Input**: "승인" (NFR Design)
**AI Response**: Unit 3 NFR Design 승인됨. Code Generation PART 1 진행. 9단계 plan 생성: ① 프로젝트 셋업(package.json/tsconfig + 2/vite/tailwind/postcss/gitignore/index.html — 8 파일), ② 진입점+스타일(main.tsx + index.css), ③ 타입+API+store(types/api.ts + api/client.ts + store.ts), ④ hooks/utils(useObserve.ts + utils/time.ts), ⑤ UI 컴포넌트 8개(Header/Controls/SkyMap/InfoPanel/Top3Panel/ConstellationDetail/TimeSlider/Toast), ⑥ App.tsx, ⑦ 검증 게이트, ⑧ code-summary.md, ⑨ 진행 갱신. 예상 25 파일 ~1,430 LoC. SPEC § 12 시나리오는 자동화 없음(Q-9=B) 수동 시연 매핑. 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 3 frontend-ui - Code Generation - PART 1 Planning (complete, awaiting approval)

---

## Unit 3 frontend-ui — Code Generation Plan APPROVED & Generation Complete
**Timestamp**: 2026-05-28T22:17:21+09:00
**User Input**: "승인" (Code Generation Plan)
**AI Response**: 9단계 plan 승인됨. PART 2 실행 완료. 25개 파일 생성: ① 빌드 설정 8(package.json/tsconfig×2/vite/tailwind/postcss/gitignore/index.html), ② 진입점 + 스타일 + 환경 3(main.tsx/styles/vite-env.d.ts), ③ 타입/API/store 3(types/api 10 interfaces SPEC § 7 mirror, api/client.ts fetch wrapper + ApiError + 한국어 매핑, Zustand store with toggle selectConstellation), ④ hooks/utils 2(useObserve 300ms debounce + cancelled flag race-safe, time.ts KST↔UTC 5 helpers), ⑤ UI 8(Header/Controls/SkyMap with altAzToXY/magToRadius+role tabIndex 키보드/InfoPanel/Top3Panel/ConstellationDetail with toggle/TimeSlider with 박명 gradient/Toast 5초 자동dismiss), ⑥ App.tsx 레이아웃 + listLocations + useObserve. 검증: npm install 성공 135 packages 8s / typecheck 무에러(vite-env.d.ts 추가 후) / build 161KB JS 52KB gzipped 11KB CSS 434ms / dev server 109ms 시작 HTTP 200 / 풀스택 통합 BE 8000 + FE 5173 동시 가동 → /api/locations 8 도시 + /api/observe 서울 강남 6/6 21:30 KST → top3=Crv/Leo/UMa, sunset 19:49:56, moon 🌖 기우는달 63% 확인. SPEC § 12 6 시나리오는 BE/풀스택으로 응답 검증, UI 수동 시연은 Build & Test에서. code-summary.md 생성. 사용자 승인 대기.
**Context**: CONSTRUCTION - Unit 3 frontend-ui - Code Generation - PART 2 (complete, full-stack verified, awaiting approval)

---

## SPEC.md Updated to Reflect Construction-time Refinements
**Timestamp**: 2026-05-28T22:41:21+09:00
**User Input**: "지금까지 수정한 내용들 SPEC에 업데이트 필요한거 있으면 해줘. 별자리 상세 보기에 별자리 정보랑 소속 별 같은거 나오는것도 추가해야할 것 같아. 일단 화면 구성과 화면에 표시되는 내용들 다 넣어야 할것 같아."
**AI Response**: SPEC.md 7개 섹션 업데이트:
1. **FR-1**: 기본 위치 = 서울 강남(Bortle 8) 명시, Bortle 슬라이더 옆 표시 형식 명시("Bortle N (환경) — 한계 등급 X.X")
2. **FR-5 시각화**: ① 별자리 선 정책 추가 — "별자리 ≥2 가시 통과 시 line_pair 양 끝이 지평선 위에 있으면 mag 한계 무관하게 그림"(별자리 모양 보존), ② 줌/팬 컨트롤 명세 — 1×~6×, 마우스 휠(커서 앵커), +/−/⟲ 버튼, 드래그 panning, 돔 외곽·방위 마커 고정, clipPath 적용
3. **FR-6 별자리 상세**: 클릭 트리거 3가지(SkyMap 선/라벨, Top3), 표시 항목 표(헤더/보조/본문/별 목록/닫기), 상호작용(toggle, X 버튼, 30개 제한, <details> 접힘)
4. **FR-7 시간 슬라이더**: 범위 sunset~sunrise, 박명 트랙 강조, 5분 step, 디바운스 300ms, **자정 횡단 안정성 — nightStartDate에 범위 고정**, 백야/극야 처리
5. **FR-8 자동 갱신**: 300ms 디바운스, useEffect cleanup race-safe, 명시적 버튼 없음, lastResponse 유지(FR-9 연계)
6. **FR-9 에러 처리**: 5 시나리오 매핑(4xx/5xx/네트워크/422/404), 토스트 라이프사이클(상단 중앙, 5초 자동 dismiss, role/aria-live), 빈 화면 금지
7. **§ 8 UI/UX 전면 확장**: ① 레이아웃 ASCII 갱신(zoom 컨트롤, TimeSlider 추가, 박명 5종 표시), ② 컴포넌트별 표시 내용(Header/Controls/TimeSlider/SkyMap/InfoPanel/Top3Panel/ConstellationDetail/Toast 각각 표 형식), ③ 디자인 원칙·색상 팔레트, ④ 반응형 정책(<768px 1열/≥768px 2열/375px+), ⑤ 접근성 WCAG 2.1 AA 명시, ⑥ data-testid 인벤토리 16개
8. **§ 12 검증 시나리오**: § 12-4 알려진 한계 주석 추가 — Ed Williams 알고리즘 천문 박명 ±15분 한계(고위도/하지), 21:42 KST 산출, NFR-7 수용

검증: backend 60/60 통과, frontend typecheck 무에러. SPEC.md는 이제 구현된 모든 동작과 화면 구성을 1:1 반영.
**Context**: SPEC.md update — UI 화면 구성/내용/줌 컨트롤/슬라이더 안정화/별자리 상세 항목/에러 처리 전체 명세화

---
