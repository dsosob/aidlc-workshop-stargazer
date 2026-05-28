# Execution Plan — StarGazer

> AI-DLC Workflow Planning 산출물.
> Requirements + User Stories를 바탕으로 이후 단계들의 EXECUTE/SKIP 여부와 단위(Unit) 분할 전략을 결정.

---

## 1. 컨텍스트 요약

| 항목 | 값 |
|---|---|
| Project Type | Greenfield |
| Spec Source | SPEC.md (워크스페이스 루트) |
| Scope | P0~P4 전부 (15개 사용자 스토리) |
| Tech Stack | FastAPI + Pandas/NumPy / React+Vite+TS+Tailwind |
| Extensions | Security: OFF, PBT: OFF |
| Deployment | localhost only (배포·DB·인증 없음) |

---

## 2. Detailed Analysis Summary

### 2.1 Change Impact Assessment

| 영역 | 영향 | 설명 |
|---|---|---|
| User-facing | **Yes** | 신규 풀스택 웹앱 — UI 전체 |
| Structural | **Yes** | 신규 backend(FastAPI) + frontend(React) 아키텍처 |
| Data model | **Yes** | Pydantic 모델, TypeScript 타입 신규 정의 |
| API | **Yes** | REST 3개 엔드포인트 신규 (`/api/observe`, `/api/locations`, `/api/constellations/{code}`) |
| NFR | **Yes** | 응답 ≤500ms, 좌표 오차 ≤1°, 박명 오차 ≤5분, 모바일 375px+ |

### 2.2 Risk Assessment

| 항목 | 평가 |
|---|---|
| **Risk Level** | **Low-Medium** |
| **Rollback Complexity** | Easy (배포 없음, 로컬 디스크만) |
| **Testing Complexity** | Moderate (천문 계산 정확성 검증 필요 — SPEC § 12 6개 시나리오) |
| **Critical Path** | Astronomy engine 정확성 (오차 ≤1°) — 이게 틀리면 다른 모든 게 무의미 |
| **Mitigation** | 천문 계산 함수는 외부 라이브러리 없이 SPEC § 4 공식 직접 구현 + 단위 테스트로 검증값 비교 |

### 2.3 Stories ↔ Layer Mapping

| Layer | Stories | Notes |
|---|---|---|
| Backend Astronomy (순수 계산) | US-2.1 | JD, LST, Alt/Az, Sun, Twilight, Moon |
| Backend API + Service | US-3.1, US-3.2, US-4.1, US-10.1 | 가시성 필터링, Top 3 점수, REST 엔드포인트 |
| Frontend UI | US-1.1~US-1.4, US-5.1, US-6.1, US-7.1, US-8.1, US-9.1, US-INFO.1 | 입력 컨트롤, 돔 맵, 상세 카드, 슬라이더, 토스트 |

→ **자연스러운 3-unit 분할이 가능함**.

---

## 3. Phase Determination — 결정과 근거

### 🔵 INCEPTION PHASE

| Stage | Status | Rationale |
|---|---|---|
| Workspace Detection | ✅ **COMPLETED** | Greenfield 확인 |
| Reverse Engineering | ⏭️ **N/A** | Greenfield (기존 코드 없음) |
| Requirements Analysis | ✅ **COMPLETED** | requirements.md 승인 완료 |
| User Stories | ✅ **COMPLETED** | 15 stories + 3 personas 승인 완료 |
| **Workflow Planning** | 🟡 **IN PROGRESS** | 본 문서 |
| **Application Design** | 🟢 **EXECUTE** | 신규 컴포넌트 다수, 서비스 레이어(천문 계산 / 가시성 / 추천 점수) 정의 필요. FE 컴포넌트 트리 정의 필요. |
| **Units Generation** | 🟢 **EXECUTE** | 3개 단위로 자연스럽게 분할 — 복잡도/책임 분리/병렬 작업 가능성을 위해 명시화 필요. |

### 🟢 CONSTRUCTION PHASE (per-unit)

| Stage | Status | Rationale |
|---|---|---|
| **Functional Design** | 🟢 **EXECUTE** | 천문 계산 6종 알고리즘, 점수 공식, 시각화 좌표 변환 등 복잡한 비즈니스 로직 — 코드 작성 전 알고리즘 의사코드 검증 필요 |
| **NFR Requirements** | 🟢 **EXECUTE** | 성능(≤500ms), 정확도(≤1°), 모바일 호환성 — unit별로 NFR 명시 필요 |
| **NFR Design** | 🟢 **EXECUTE** | 메모리 로딩 전략, 디바운스 패턴, 다크 테마 일관성 등 NFR 패턴 설계 |
| **Infrastructure Design** | 🔴 **SKIP** | SPEC § 11 명시: "배포 없음, localhost dev 서버만". 클라우드/CDK/컨테이너 매핑 불필요. uvicorn/Vite dev 서버 명령어 1줄로 충분 — Build and Test 단계에서 다룸. |
| **Code Generation** | 🟢 **EXECUTE** | (ALWAYS) Per-unit 코드 생성 |
| **Build and Test** | 🟢 **EXECUTE** | (ALWAYS) 단위 + 통합 테스트(SPEC § 12 6개 시나리오 자동화) |

### 🟡 OPERATIONS PHASE

| Stage | Status | Rationale |
|---|---|---|
| Operations | ⏭️ **PLACEHOLDER** | 워크플로우 placeholder — 본 워크샵 범위 외 |

---

## 4. Unit Decomposition Preview (Units Generation 단계에서 상세화)

3개의 unit으로 분할 예정. 각 unit은 **단일 책임**, **명확한 인터페이스**, **독립 테스트 가능성**을 갖춤.

### Unit 1: `backend-astronomy` — 천문 계산 엔진 (순수 함수)
- **책임**: SPEC § 4 알고리즘을 외부 의존성 없이 구현
- **포함 모듈**: `julian.py`, `sidereal.py`, `coordinates.py`, `sun.py`, `twilight.py`, `moon.py`
- **의존성**: Python stdlib(math, datetime)만
- **테스트**: pytest 단위 테스트 — 검증값 비교 (Alt/Az ±1°, 박명 ±5분, 보름달 illumination ≈ 100%)
- **매핑 스토리**: US-2.1 (cross-cutting)
- **사이즈 추정**: M (~6 모듈, ~500 LoC)

### Unit 2: `backend-api` — FastAPI 앱 + 비즈니스 로직
- **책임**: Unit 1의 천문 함수와 데이터(stars.csv/constellations.json)를 조합해 REST API 제공
- **포함 모듈**: `main.py`, `routers/observe.py`, `routers/locations.py`, `routers/constellations.py`, `models/*.py`(Pydantic), `services/data_loader.py`, `services/observation.py`, `services/recommendation.py`, `services/visibility.py`
- **의존성**: Unit 1, FastAPI, Pydantic, Pandas, NumPy
- **테스트**: pytest + FastAPI TestClient — SPEC § 12 6개 검증 시나리오
- **매핑 스토리**: US-3.1, US-3.2, US-4.1, US-10.1
- **사이즈 추정**: L (~10 모듈, ~700 LoC + 테스트)

### Unit 3: `frontend-ui` — React+Vite+TS+Tailwind UI
- **책임**: 입력 컨트롤, 돔 맵 시각화, 상세 카드, 시간 슬라이더, 에러 토스트 등 UI 전체
- **포함 모듈**: `App.tsx`, `components/Header.tsx`, `components/Controls.tsx`, `components/SkyMap.tsx`, `components/InfoPanel.tsx`, `components/Top3Panel.tsx`, `components/ConstellationDetail.tsx`, `components/TimeSlider.tsx`, `components/Toast.tsx`, `api/client.ts`, `types/api.ts`, `hooks/useObserve.ts`(디바운스)
- **의존성**: Unit 2의 API 계약 (코드 의존성은 없음 — TypeScript 타입만 동기)
- **테스트**: 본 범위에서 자동화 테스트 제외 (Q9=B). 검증 시나리오는 수동 시연(SPEC § 12).
- **매핑 스토리**: US-1.1, US-1.2, US-1.3, US-1.4, US-5.1, US-6.1, US-7.1, US-8.1, US-9.1, US-INFO.1
- **사이즈 추정**: L (~12 컴포넌트, ~1,000 LoC)

### Unit 의존 관계

```
Unit 1 (Astronomy, 순수 함수)
        │
        │ import
        ▼
Unit 2 (Backend API)
        │
        │ HTTP (REST)
        ▼
Unit 3 (Frontend UI)
```

- **빌드 순서**: Unit 1 → Unit 2 → Unit 3
- **개발 순서**: Unit 1 먼저 (테스트 자체 검증) → Unit 2 (API 계약 확정) → Unit 3
- **병렬 작업 가능성**: Unit 2 API 계약 확정 후 Unit 3 병렬 작업 가능 (워크샵에서는 직렬로 진행)

---

## 5. Workflow Visualization

```mermaid
flowchart TD
    Start(["User Request"])

    subgraph INCEPTION["🔵 INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RE["Reverse Engineering<br/><b>SKIP (Greenfield)</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>COMPLETED</b>"]
        WP["Workflow Planning<br/><b>IN PROGRESS</b>"]
        AD["Application Design<br/><b>EXECUTE</b>"]
        UG["Units Generation<br/><b>EXECUTE</b>"]
    end

    subgraph CONSTRUCTION["🟢 CONSTRUCTION PHASE (per Unit x3)"]
        FD["Functional Design<br/><b>EXECUTE</b>"]
        NFRA["NFR Requirements<br/><b>EXECUTE</b>"]
        NFRD["NFR Design<br/><b>EXECUTE</b>"]
        ID["Infrastructure Design<br/><b>SKIP (localhost only)</b>"]
        CG["Code Generation<br/><b>EXECUTE</b>"]
        BT["Build and Test<br/><b>EXECUTE</b>"]
    end

    subgraph OPERATIONS["🟡 OPERATIONS PHASE"]
        OPS["Operations<br/><b>PLACEHOLDER</b>"]
    end

    Start --> WD
    WD --> RA
    RA --> US
    US --> WP
    WP --> AD
    AD --> UG
    UG --> FD
    FD --> NFRA
    NFRA --> NFRD
    NFRD --> ID
    ID --> CG
    CG -.->|Next Unit| FD
    CG --> BT
    BT --> End(["Complete"])

    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style US fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style AD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style UG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRA fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style RE fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style ID fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style OPS fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style INCEPTION fill:#BBDEFB,stroke:#1565C0,stroke-width:3px,color:#000
    style CONSTRUCTION fill:#C8E6C9,stroke:#2E7D32,stroke-width:3px,color:#000
    style OPERATIONS fill:#FFF59D,stroke:#F57F17,stroke-width:3px,color:#000
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

### Text Alternative (Fallback)

```
Phase 1: INCEPTION
  - Workspace Detection         [COMPLETED]
  - Reverse Engineering         [SKIP — Greenfield]
  - Requirements Analysis       [COMPLETED]
  - User Stories                [COMPLETED]
  - Workflow Planning           [IN PROGRESS]
  - Application Design          [EXECUTE]
  - Units Generation            [EXECUTE]

Phase 2: CONSTRUCTION (loop x3 — Unit 1: backend-astronomy → Unit 2: backend-api → Unit 3: frontend-ui)
  Per unit:
    - Functional Design         [EXECUTE]
    - NFR Requirements          [EXECUTE]
    - NFR Design                [EXECUTE]
    - Infrastructure Design     [SKIP — localhost only]
    - Code Generation           [EXECUTE]
  After all 3 units:
    - Build and Test            [EXECUTE]

Phase 3: OPERATIONS
  - Operations                  [PLACEHOLDER]
```

---

## 6. 산출물 인벤토리 (예정)

이후 stage들이 만들 문서·코드 목록.

### Inception 산출물
- `aidlc-docs/inception/application-design/components.md`, `services.md`, `component-diagram.md`
- `aidlc-docs/inception/application-design/units/unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`

### Construction 산출물 (per unit)
- `aidlc-docs/construction/{unit}/functional-design/functional-design.md`
- `aidlc-docs/construction/{unit}/nfr-requirements/nfr-requirements.md`
- `aidlc-docs/construction/{unit}/nfr-design/nfr-design.md`
- `aidlc-docs/construction/{unit}/code/code-generation-plan.md`, `code-summary.md`
- 실제 코드는 워크스페이스 루트의 `backend/`, `frontend/`에 생성

### Build/Test 산출물
- `aidlc-docs/construction/build-and-test/build-instructions.md`
- `aidlc-docs/construction/build-and-test/unit-test-instructions.md`
- `aidlc-docs/construction/build-and-test/integration-test-instructions.md`
- `aidlc-docs/construction/build-and-test/build-and-test-summary.md`

---

## 7. Estimated Timeline

| Phase | 단계 수 | 예상 노력 |
|---|---|---|
| Application Design | 1 | 짧음 (컴포넌트 트리 + 서비스 레이어 그림) |
| Units Generation | 1 | 짧음 (3 unit 명시) |
| Per-Unit Construction (×3) | 3×5 = 15 stage 호출 | 중간 — Unit 1·2 코드 생성이 핵심 |
| Build and Test | 1 | 짧음 (테스트 실행 지침) |

워크샵 컨텍스트(약 40분 Construction)에서는 stage별 사용자 승인 단계를 빠르게 통과하며 진행 예정.

---

## 8. Success Criteria

- [ ] `backend/` `frontend/` 디렉토리에 SPEC § 2 구조대로 코드 생성됨
- [ ] `uvicorn main:app --reload` 실행 시 `http://localhost:8000`에서 API 동작
- [ ] `npm run dev` 실행 시 `http://localhost:5173`에서 UI 동작 + 백엔드 호출
- [ ] pytest 단위 테스트 + FastAPI TestClient 통합 테스트 모두 통과
- [ ] SPEC § 12의 6개 검증 시나리오 자동/수동 검증 완료
- [ ] mockup.html과 시각적으로 부합하는 다크 테마 UI

---

## 9. Stage Sequence (실행 순서)

1. **Application Design** (다음)
2. **Units Generation**
3. **Construction Loop** (Unit 1 → Unit 2 → Unit 3 각각에 대해 FD → NFR-R → NFR-D → CG)
4. **Build and Test**
5. (Operations — placeholder)
