# Unit of Work Plan — StarGazer

> **목적**: Application Design에서 도출된 3-unit 분할을 정식 산출물로 명시.
> 대부분의 결정은 이미 `execution-plan.md`(Workflow Planning)와 `application-design.md`에서 확정됨. 본 plan은 그것을 검토하고 1개의 미확정 사항만 확인.

---

## A. 이미 확정된 결정 (재확인용)

| 항목 | 결정 | 출처 |
|---|---|---|
| Unit 개수 | **3개** | execution-plan.md § 4 |
| Unit 1 이름 | `backend-astronomy` | execution-plan.md § 4 |
| Unit 2 이름 | `backend-api` | execution-plan.md § 4 |
| Unit 3 이름 | `frontend-ui` | execution-plan.md § 4 |
| 의존 관계 | Unit1 → Unit2 → Unit3 (직렬) | execution-plan.md § 4 |
| 디렉토리 | `backend/astronomy/`, `backend/`, `frontend/` | application-design.md § 7 |
| 배포 모델 | localhost monolith (microservice 아님) | SPEC § 11 |
| 데이터 파일 | `data/` 워크스페이스 루트 → `backend/data/` symlink | application-design.md § 7 |

---

## B. PART 2 실행 체크리스트

- [x] Step 12-13: 본 plan 로드 및 산출물 생성
- [x] `unit-of-work.md` 생성 — 3개 unit 정의, 책임, 모듈 목록, 코드 조직 전략
- [x] `unit-of-work-dependency.md` 생성 — 의존 매트릭스, 빌드 순서, 인터페이스 계약
- [x] `unit-of-work-story-map.md` 생성 — 15개 스토리 → unit 매핑
- [x] Unit 경계와 의존성 검증
- [x] 모든 스토리가 1+개 unit에 할당되었는지 확인 (15/15 ✓)
- [x] aidlc-state.md 갱신
- [ ] 사용자 승인 대기

---

## C. 임베디드 질문 (사용자 입력 필요)

> 이미 결정된 사항이 많아 1개 질문만 남았습니다.

### Question A: Unit 1과 Unit 2의 코드 조직 방식
백엔드는 단일 Python 패키지(`backend/`)에 두 unit이 함께 살게 됩니다. 두 unit을 어떻게 분리할까요?

A) **단일 패키지 + 디렉토리 분리 (권장)**
- `backend/astronomy/`(Unit 1, 순수 함수) + `backend/services/` `backend/routers/`(Unit 2)
- `pyproject.toml` 1개 — 한 번에 `pip install -e .`로 설치
- 테스트도 `backend/tests/`에 함께 위치 (단위 테스트는 unit별로 파일 분리)
- 워크샵 데모에 가장 단순

B) **두 개의 분리된 패키지**
- `backend/astronomy/pyproject.toml` + `backend/api/pyproject.toml`
- Unit 2가 Unit 1을 로컬 의존성으로 참조 (`pip install -e ../astronomy`)
- 더 엄격한 분리, 하지만 워크샵 컨텍스트에는 과함

C) **Unit 1을 외부 저장소로 분리** (단일 라이브러리화)
- 워크샵 범위 외

X) Other (please describe after [Answer]: tag below)

[Answer]: A

---

> ✅ 답변 후 **"답변 완료"** 또는 **"done"**이라고 알려주세요. 추천은 **A**입니다.
