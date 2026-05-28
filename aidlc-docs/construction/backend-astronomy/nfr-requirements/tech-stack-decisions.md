# Tech Stack Decisions — Unit 1 `backend-astronomy`

## 1. 채택 기술 (확정)

| 분류 | 기술 | 버전 | 근거 |
|---|---|---|---|
| 언어 | Python | **3.11+** | SPEC § 2 명시 |
| 표준 라이브러리 | `math` | 3.11+ stdlib | 삼각함수, 상수 (`pi`) |
| 표준 라이브러리 | `datetime` | 3.11+ stdlib | datetime, date, timedelta, timezone |

## 2. 명시적으로 사용 안 하는 기술

| 후보 | 사용 안 함 근거 |
|---|---|
| **AstroPy** | SPEC § 2 의존성 정책 ("외부 천문 라이브러리 사용 안 함"). 본 워크샵은 SPEC § 4 공식을 직접 구현해 학습 가치 확보 |
| **Skyfield** | 상동 |
| **NumPy** | Unit 1에서는 사용 안 함 (scalar 함수만). NumPy는 Unit 2의 visibility.py에서 벡터화 시 사용 |
| **Pandas** | Unit 1은 데이터 파일 읽지 않음. Unit 2의 DataLoader에서 사용 |
| **scipy.special** | 본 알고리즘에 특수 함수 불필요 |

## 3. 의존성 선언 위치

`backend/pyproject.toml`의 `[project.dependencies]` 섹션에 Python 표준 라이브러리는 명시 불필요. 다만 Python 버전 제약 명시:

```toml
[project]
requires-python = ">=3.11"
```

## 4. Tech Stack 결정의 영향

- **빌드**: 추가 의존성 없음 → `pip install -e .` 한 번으로 끝
- **테스트**: pytest만 추가 (Unit 1·2 공통)
- **이식성**: Python 3.11+가 설치된 모든 OS에서 동작 (mac/Linux/Windows)
- **워크샵 시연**: 의존성 다운로드 시간 < 5초 (pytest만)
