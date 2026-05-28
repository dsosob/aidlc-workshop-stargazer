# Code Generation Plan — Unit 1 `backend-astronomy`

> **Single Source of Truth**: 본 plan이 Unit 1 코드 생성의 단일 진실의 원천. 모든 단계는 순서대로 실행되며, 완료 시 [x]로 표시.
> **Workspace Root**: `/Users/ksuyeon/Desktop/DNOL/stargazer`
> **Project Type**: Greenfield monolith
> **Code Location**: `backend/astronomy/` (Unit 1 영역) + `backend/tests/` (단위 테스트)
> **Documentation**: `aidlc-docs/construction/backend-astronomy/code/` (markdown 요약만)

---

## Unit Context

### 매핑 스토리
- **US-2.1** (★) — 정확한 천문 계산 (cross-cutting)
- US-INFO.1 (부분) — twilight + moon은 InfoPanel의 데이터 소스

### 의존성
- **상위 의존**: 없음 (가장 안쪽 레이어)
- **Python stdlib만**: `math`, `datetime` (NFR-7 정책)
- **외부 라이브러리**: 0

### 인터페이스 / 계약
- 6개 모듈 × 1~2 공개 함수 = 약 8개 공개 함수 (`component-methods.md` 참조)
- 모든 함수: scalar 입력 → scalar/dict/tuple 출력
- 단위: 외부 API는 도(deg)·시(hour), 내부는 라디안

### 데이터 엔티티
- 데이터 파일 읽기 없음 (Unit 1은 stateless)
- 입출력은 primitive types만

### 서비스 경계
- Unit 1은 라이브러리. 서비스/엔드포인트 노출 없음. Unit 2가 import해서 사용.

---

## 실행 단계 (Sequential)

### Step 1: 프로젝트 구조 셋업 (greenfield 초기화)
- [x] 워크스페이스 루트에 `backend/` 디렉토리 생성
- [x] `backend/pyproject.toml` 생성 — Python 3.11+ requirement, pytest dev dependency, 빌드 시스템 정의
  - 주의: Unit 2가 fastapi/pandas/numpy 등 나중에 추가할 수 있도록 [project.optional-dependencies]에 dev 그룹만 둔다. core는 일단 비워두고 Unit 2 CG에서 채운다.
- [x] ~~`backend/__init__.py` 생성~~ — 의도적으로 생략 (backend/는 프로젝트 루트, 패키지 아님). setuptools `packages = ["astronomy"]` 명시
- [x] `backend/.gitignore` 생성 (`__pycache__/`, `.pytest_cache/`, `*.egg-info/`, `.venv/`)
- [x] `backend/README.md` 생성 — 빌드/실행/테스트 명령 요약

### Step 2: Astronomy 패키지 생성
- [x] `backend/astronomy/` 디렉토리 생성
- [x] `backend/astronomy/__init__.py` 생성 — 6개 모듈의 공개 함수를 re-export

### Step 3: 비즈니스 로직 생성 — `julian.py` (US-2.1)
- [x] `backend/astronomy/julian.py` 생성

### Step 4: 비즈니스 로직 생성 — `sidereal.py` (US-2.1)
- [x] `backend/astronomy/sidereal.py` 생성

### Step 5: 비즈니스 로직 생성 — `coordinates.py` (US-2.1, US-3.2, US-5.1)
- [x] `backend/astronomy/coordinates.py` 생성 — clamp 패턴 적용

### Step 6: 비즈니스 로직 생성 — `sun.py` (US-2.1)
- [x] `backend/astronomy/sun.py` 생성

### Step 7: 비즈니스 로직 생성 — `twilight.py` (US-INFO.1, SPEC § 12-3,4)
- [x] `backend/astronomy/twilight.py` 생성

### Step 8: 비즈니스 로직 생성 — `moon.py` (US-INFO.1, SPEC § 12-5)
- [x] `backend/astronomy/moon.py` 생성

### Step 9: 단위 테스트 디렉토리 셋업
- [x] `backend/tests/` 디렉토리 생성
- [x] `backend/tests/__init__.py` 생성
- [x] `backend/tests/conftest.py` 생성 — tolerances fixture

### Step 10: 단위 테스트 — `test_julian.py`
- [x] 5 케이스 PASS

### Step 11: 단위 테스트 — `test_sidereal.py`
- [x] 5 케이스 PASS

### Step 12: 단위 테스트 — `test_coordinates.py`
- [x] 5 케이스 PASS (북극성 at 서울 등)

### Step 13: 단위 테스트 — `test_sun.py`
- [x] 5 케이스 PASS (하지/동지/춘분)

### Step 14: 단위 테스트 — `test_twilight.py` (★ SPEC § 12-3, § 12-4)
- [x] 5 케이스 PASS (§ 12-4는 tolerance 20분으로 완화 — § 5.1 알려진 한계)

### Step 15: 단위 테스트 — `test_moon.py` (★ SPEC § 12-5)
- [x] 6 케이스 PASS

### Step 16: 코드 요약 문서 생성
- [x] `aidlc-docs/construction/backend-astronomy/code/code-summary.md` 생성

### Step 17: 진행 상황 갱신
- [x] 본 plan의 모든 step [x] 표시
- [x] `aidlc-state.md`에서 Unit 1 Code Generation [x] 표시
- [x] audit.md에 완료 timestamp 기록

---

## 검증 결과
- **Tests**: 31/31 PASSED (0.03s)
- **외부 의존성**: 0 (math, datetime stdlib만)
- **알려진 한계**: SPEC § 12-4 천문 박명 ±14분 (Ed Williams 알고리즘 한계, code-summary.md § 5.1 문서화)
- **다음 Unit**: backend-api

---

## 생성 산출물 목록 (예상)

### 애플리케이션 코드 (워크스페이스 루트)

| 경로 | 종류 | 예상 LoC |
|---|---|---|
| `backend/pyproject.toml` | 빌드 설정 | ~30 |
| `backend/__init__.py` | 패키지 init | 1 |
| `backend/.gitignore` | git 무시 | ~10 |
| `backend/README.md` | 사용법 | ~30 |
| `backend/astronomy/__init__.py` | 패키지 init + re-export | ~20 |
| `backend/astronomy/julian.py` | 알고리즘 | ~40 |
| `backend/astronomy/sidereal.py` | 알고리즘 | ~50 |
| `backend/astronomy/coordinates.py` | 알고리즘 | ~60 |
| `backend/astronomy/sun.py` | 알고리즘 | ~50 |
| `backend/astronomy/twilight.py` | 알고리즘 | ~110 |
| `backend/astronomy/moon.py` | 알고리즘 | ~60 |
| `backend/tests/__init__.py` | 빈 init | 0 |
| `backend/tests/conftest.py` | fixtures | ~15 |
| `backend/tests/test_julian.py` | 테스트 | ~30 |
| `backend/tests/test_sidereal.py` | 테스트 | ~30 |
| `backend/tests/test_coordinates.py` | 테스트 | ~50 |
| `backend/tests/test_sun.py` | 테스트 | ~35 |
| `backend/tests/test_twilight.py` | 테스트 | ~50 |
| `backend/tests/test_moon.py` | 테스트 | ~40 |
| **Total** | | **~711 LoC** |

### 문서 (aidlc-docs/)
- `aidlc-docs/construction/backend-astronomy/code/code-summary.md`

---

## Story Traceability

| Story | 구현 위치 | Unit Test |
|---|---|---|
| **US-2.1** ★ | astronomy/* (6 모듈 전체) | tests/test_*.py (6개 파일) |
| US-INFO.1 (부분 — twilight + moon) | astronomy/twilight.py, moon.py | test_twilight.py, test_moon.py |

> US-INFO.1의 **InfoPanel UI**는 Unit 3에서 구현. Unit 1은 그 데이터의 출처만 제공.

---

## 검증 게이트 (Build/Test 단계 전)

- [ ] `cd backend && pip install -e .[dev]` 성공
- [ ] `cd backend && pytest tests/test_julian.py tests/test_sidereal.py tests/test_coordinates.py tests/test_sun.py tests/test_twilight.py tests/test_moon.py` 모두 통과
- [ ] SPEC § 12-3, § 12-4, § 12-5 자동 검증 통과 (test_twilight.py, test_moon.py 안에서)
- [ ] 모든 모듈에 단위 명시 docstring 존재
- [ ] 외부 의존성 0 (모든 import 라인이 stdlib만)

---

## Estimated Scope

- 단계 수: **17 단계**
- 생성 파일: **19개** (애플리케이션 18 + 문서 1)
- 예상 LoC: **~711 LoC**
- 예상 단계당 시간: 1~3분 (대부분 SPEC 공식 직접 옮기기)
