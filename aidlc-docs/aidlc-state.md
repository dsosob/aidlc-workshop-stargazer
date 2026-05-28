# AI-DLC State Tracking

## Project Information
- **Project Name**: StarGazer (별자리 관측 플래너)
- **Project Type**: Greenfield
- **Start Date**: 2026-05-26T17:19:58+09:00
- **Current Stage**: INCEPTION - Requirements Analysis
- **Spec Source**: SPEC.md (워크스페이스 루트)

## Workspace State
- **Existing Code**: No
- **Programming Languages**: N/A (예정: Python 3.11+, TypeScript)
- **Build System**: N/A (예정: pyproject.toml, npm)
- **Project Structure**: Empty (보일러플레이트 미생성)
- **Reverse Engineering Needed**: No
- **Workspace Root**: /Users/ksuyeon/Desktop/DNOL/stargazer

## Code Location Rules
- **Application Code**: Workspace root (NEVER in aidlc-docs/)
  - Backend: `backend/`
  - Frontend: `frontend/`
  - Data: `data/` (이미 존재)
- **Documentation**: aidlc-docs/ only
- **Spec**: SPEC.md (워크스페이스 루트, 변경 금지)

## Pre-existing Assets
- `SPEC.md` — 프로젝트 명세 (요구사항/API/알고리즘)
- `data/stars.csv` — 8,920개 별 데이터 (mag ≤ 6.5)
- `data/constellations.json` — 88개 별자리 정의
- `docs/REQUIREMENTS.md`, `docs/TECH_STACK.md`, `docs/CONSTRAINTS.md` — 워크샵 사전 기획 문서
- `docs/mockup.html` — UI/UX 시안

## Extension Configuration
| Extension | Enabled | Decided At |
|---|---|---|
| Security Baseline | No | Requirements Analysis (Q1=B) |
| Property-Based Testing | No | Requirements Analysis (Q2=C) |

## Scope Decision
- **Priority Range**: P0~P4 전부 (Q3=C)
- **Language**: 한국어만 (Q4=A)
- **Location Input**: SPEC 그대로 - 드롭다운 8곳 + 직접 입력 (Q5=A)
- **Data Loading**: 백엔드 시작 시 메모리 1회 로드 (Q6=A)
- **Communication Trigger**: 디바운스 300ms 자동 호출 (Q7=A)
- **Error UX**: 토스트/배너 + 마지막 정상 화면 유지 (Q8=A)
- **Test Coverage**: 천문 계산 단위 테스트 + FastAPI 통합 테스트 (Q9=B)
- **Boilerplate**: 처음부터 새로 작성 (Q10=A)

## Stage Progress
### 🔵 INCEPTION PHASE
- [x] Workspace Detection
- [ ] Reverse Engineering (N/A — Greenfield)
- [x] Requirements Analysis (APPROVED 2026-05-26T17:28:57+09:00)
- [x] User Stories (APPROVED 2026-05-26T17:43:34+09:00)
- [x] Workflow Planning (APPROVED 2026-05-26T17:46:20+09:00)
- [x] Application Design (APPROVED 2026-05-26T17:57:00+09:00)
- [x] Units Generation (APPROVED 2026-05-26T18:04:04+09:00)

### 🟢 CONSTRUCTION PHASE
- [ ] Per-Unit Loop (×3 units)
  - **Unit 1 `backend-astronomy`** ✅ COMPLETE (2026-05-26T18:43:46+09:00)
  - **Unit 2 `backend-api`** ✅ COMPLETE (60/60 tests, 22.5ms /observe)
  - **Unit 3 `frontend-ui`**
    - [x] Functional Design (APPROVED 2026-05-28T22:08:03+09:00)
    - [x] NFR Requirements (APPROVED 2026-05-28T22:14:00+09:00)
    - [x] NFR Design (APPROVED 2026-05-28T22:15:30+09:00)
    - [ ] (Infrastructure Design — SKIP)
    - [x] Code Generation (PART 2 complete — typecheck OK, build 52KB gzipped, full-stack verified — awaiting approval)
  - Per unit stages: Functional Design (EXECUTE) → NFR Requirements (EXECUTE) → NFR Design (EXECUTE) → Infrastructure Design (SKIP) → Code Generation (EXECUTE)
- [ ] Build and Test — EXECUTE

### 🟡 OPERATIONS PHASE
- [ ] Operations (Placeholder — out of scope)
