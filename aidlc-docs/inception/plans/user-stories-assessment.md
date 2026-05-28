# User Stories Assessment — StarGazer

## Request Analysis
- **Original Request**: SPEC.md 기반 별자리 관측 플래너 웹앱 개발
- **User Impact**: **Direct** — 사용자가 직접 입력하고 결과를 보는 풀스택 웹앱
- **Complexity Level**: **Medium** — 천문 계산 + 시각화 + 다중 컴포넌트(BE/FE/Data)
- **Stakeholders**: 워크샵 참가자 + 데모 관람자 (3개 페르소나 — 일반인, 동호인, 여행자)

## Assessment Criteria Met

### High Priority Indicators (모두 해당)
- [x] **New User Features**: 신규 사용자 대면 기능 전체 (FR-1~FR-10)
- [x] **Multi-Persona Systems**: SPEC § 1에서 명시한 3개 사용자 유형
- [x] **Customer-Facing APIs**: REST API 3개 엔드포인트(`/api/observe`, `/api/locations`, `/api/constellations/{code}`)
- [x] **Complex Business Logic**: 가시성 필터링, 추천 점수, 시간 슬라이더 등 다중 시나리오

### Medium Priority Factors
- [x] **Scope**: BE + FE + Data 3개 컴포넌트, P0~P4 5단계 우선순위
- [x] **Testing**: SPEC § 12의 6개 검증 시나리오 자동화 → user story acceptance criteria로 매핑하기에 적합
- [x] **Stakeholders**: 워크샵에서 시연·교육 도구로 사용 (참가자가 결과 검수)

### Expected Benefits
- **테스트 케이스 생성 기반**: AC(acceptance criteria)가 통합 테스트 시나리오로 직접 매핑됨 (NFR-8)
- **Unit 분할 명확화**: 다음 단계(Workflow Planning, Units Generation)에서 BE 천문 계산 / BE API / FE UI 단위로 자연스럽게 나뉨
- **워크샵 교보재**: AI-DLC가 "요구사항 → 스토리 → 구현"을 어떻게 잇는지 보여주는 핵심 산출물
- **P3/P4 가치 명료화**: 시간 슬라이더(P4), 별자리 상세(P3) 같은 보너스 기능의 사용자 가치를 스토리로 정의

## Decision

**Execute User Stories**: **Yes**

**Reasoning**:
- 신규 greenfield 사용자 대면 앱이며, 위 High Priority 지표 4개를 모두 충족.
- SPEC.md가 기능을 잘 정의했지만 "사용자가 *왜* 이 기능을 원하는가"는 페르소나 단위로 정리된 적이 없음. 스토리로 보강.
- Acceptance Criteria가 NFR-8의 통합 테스트 자동화로 직결되어 비용 대비 효익이 분명함.
- 워크샵 컨텍스트상 산출물 자체가 학습 가치를 가짐.

## Expected Outcomes
1. `personas.md`에 3개 페르소나 (일반인/동호인/여행자) 명시 — 동기·기술 수준·주요 사용 시나리오 포함
2. `stories.md`에 FR-1~FR-10을 사용자 스토리로 변환, 각 스토리에 INVEST 준수 + AC 명시
3. 스토리는 우선순위(P0~P4)와 페르소나에 맞춰 그룹화
4. AC가 SPEC § 12 검증 시나리오 6개를 모두 포함하도록 매핑
