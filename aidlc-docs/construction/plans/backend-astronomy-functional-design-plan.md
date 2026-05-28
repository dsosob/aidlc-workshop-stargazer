# Functional Design Plan — Unit 1 `backend-astronomy`

> SPEC § 4가 알고리즘 공식을 매우 상세히 명시했고 Application Design에서 모듈 구조도 확정. 본 단계에서는 **질문 없이 산출물 3개를 즉시 생성**.

## 산출물 체크리스트
- [x] `business-logic-model.md` — 6 알고리즘의 Python 의사코드와 데이터 흐름
- [x] `business-rules.md` — 엣지 케이스, 검증 규칙, 상수, 정밀도 정책
- [x] `domain-entities.md` — 타입 시그니처와 dataclass

## 입력 컨텍스트
- SPEC § 4.1 ~ § 4.6 (알고리즘 공식)
- `aidlc-docs/inception/application-design/component-methods.md` § Backend Astronomy
- `aidlc-docs/inception/application-design/unit-of-work.md` § 2 Unit 1

## 모호점 해결 (질문 불요)
- **단위 정책**: SPEC 그대로 — 외부 API는 도(degree)·시(hours) 사용, 내부 삼각함수는 라디안으로 변환
- **시간대**: `compute_twilight_times`는 `tz_offset_hours: float` 파라미터를 받아 SPEC § 11 기본값 +9 외에도 호환
- **해가 뜨지 않거나 지지 않는 경우**: `cosH > 1` 또는 `< -1` 시 `None` 반환 (SPEC § 4.5 명시)
- **순수 함수**: 모든 함수는 stdlib만 사용, I/O·전역 상태·예외 부작용 없음
