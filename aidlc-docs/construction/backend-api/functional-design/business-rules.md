# Business Rules — Unit 2 `backend-api`

> 비즈니스 규칙·검증·상수·정밀도 정책.

---

## 1. 상수 / 매핑

### 1.1 Bortle → 한계 등급 (SPEC § 5)

```python
BORTLE_TO_MAG = {
    1: 6.5,   # 최상의 어둠
    2: 6.3,   # 전형적 어두운 곳
    3: 6.0,   # 시골 하늘
    4: 5.5,   # 시골/교외 경계
    5: 5.0,   # 교외 하늘
    6: 4.5,   # 밝은 교외
    7: 4.0,   # 교외/도시 경계
    8: 3.5,   # 도시 하늘
    9: 3.0,   # 도심
}
```

### 1.2 Bortle → 환경 설명 (UI 표시용, 한국어)

```python
BORTLE_DESCRIPTION = {
    1: "최상의 어둠", 2: "전형적 어두운 곳", 3: "시골 하늘",
    4: "시골/교외 경계", 5: "교외 하늘", 6: "밝은 교외",
    7: "교외/도시 경계", 8: "도시 하늘", 9: "도심",
}
```

### 1.3 점수 가중치 (SPEC § FR-4)

```python
VISIBILITY_WEIGHT = 0.4
ALTITUDE_WEIGHT = 0.35
STAR_COUNT_WEIGHT = 0.25
SCORE_OUTPUT_SCALE = 10.0   # 응답 시 0~1 → 0~10 스케일링 (UI mockup 일관성)
```

### 1.4 가시성 규칙

```python
MIN_VISIBLE_STARS_PER_CONSTELLATION = 2     # SPEC § FR-3
HORIZON_DEG = 0.0                            # alt > 0 = 지평선 위
```

### 1.5 시간대

```python
DEFAULT_TZ_OFFSET_HOURS = 9.0     # KST (SPEC § 11)
```

### 1.6 데이터 파일 경로

`backend/data/` symlink → 워크스페이스 루트 `data/`로 통일.

```python
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
STARS_CSV = DATA_DIR / "stars.csv"
CONSTELLATIONS_JSON = DATA_DIR / "constellations.json"
```

`main.py`의 `create_app()`이 이 경로를 사용해 `DataLoader`를 1회 인스턴스화.

---

## 2. 입력 검증 규칙 (Pydantic v2)

### 2.1 `ObserveRequest`

| 필드 | 타입 | 제약 | 위반 시 |
|---|---|---|---|
| `latitude` | float | `-90 <= x <= 90` | HTTP 422 |
| `longitude` | float | `-180 <= x <= 180` | HTTP 422 |
| `datetime_utc` | datetime | ISO 8601 (FastAPI가 자동 파싱) | HTTP 422 |
| `bortle_class` | int | `1 <= x <= 9` | HTTP 422 |

### 2.2 Path/Query 검증

- `GET /api/constellations/{code}`: `code`는 자유 문자열, 존재하지 않으면 HTTP 404

---

## 3. 가시성 알고리즘 비즈니스 규칙

### 3.1 별 가시 조건

별 ` row`가 응답 `visible_stars`에 포함되는 조건 (AND):
1. `row.alt > 0` (지평선 위)
2. `row.mag <= bortle_to_limiting_mag(req.bortle_class)`

### 3.2 별자리 표시 조건 (SPEC § FR-3)

별자리 `code`가 응답 `constellations`에 포함되는 조건:
- 별자리 내 가시 별이 **2개 이상** (`MIN_VISIBLE_STARS_PER_CONSTELLATION`)

### 3.3 line_pairs_with_coords 규칙

`line_pairs_with_coords` 항목의 포함 조건:
- 한 line_pair `[HIP_A, HIP_B]`의 **두 별이 모두 가시**일 때만 포함
- 한 끝이라도 가시가 아니면 그 line은 제외 (UI에서 끊어진 선처럼 표시되지 않음)

### 3.4 total_star_count 정의

`total_star_count` = stars.csv 전체에서 `con == code`인 별의 개수 (가시 여부 무관).

> 이 값은 항상 일정하므로 DataLoader에서 사전 계산하여 캐시 가능 (NFR Design에서 다룸).

---

## 4. 점수 계산 비즈니스 규칙 (SPEC § FR-4)

### 4.1 altitude_score 커브 (Functional Design 결정)

```
altitude_score(avg_alt):
    avg_alt ≤ 0  or  ≥ 90  →  0.0
    0 < avg_alt < 30       →  avg_alt / 30           # 선형 증가
    30 ≤ avg_alt ≤ 80      →  1.0                    # 최고
    80 < avg_alt < 90      →  (90 - avg_alt) / 10    # 선형 감소
```

### 4.2 visibility_pct & star_count_score

SPEC § FR-4의 두 정의가 동일하므로 본 구현은 한 번 계산 후 두 항목에 동일 값 사용:

```
visibility_pct = star_count_score = visible_stars / total_stars
```

### 4.3 최종 점수

```
score_internal = 0.4 * visibility_pct + 0.35 * altitude_score + 0.25 * star_count_score
              ∈ [0, 1]

score_response = round(score_internal * 10, 2)
              ∈ [0.00, 10.00]   (UI mockup의 "9.2" 표시와 일치)
```

### 4.4 Top 3 추출

- `scored.sort(key=score, reverse=True)[:3]`의 `code` 리스트
- 동점일 경우 사전 순으로 stable sort (Python 기본 동작)

---

## 5. 별자리 상세 (SPEC § FR-6)

### 5.1 정렬

`stars` 배열은 **mag 오름차순** (밝은 별 먼저).

### 5.2 None 처리

- `proper`: 빈 문자열 또는 NaN → `null` (TS `string | null` 미러)
- `bayer`: 동일

---

## 6. 응답 직렬화 규칙

### 6.1 datetime → ISO 8601 string

Pydantic v2의 default `mode="json"` 직렬화 사용. timezone-aware datetime은 ISO 8601 with offset (예: `2026-06-06T19:48:00+09:00`).

### 6.2 None → JSON null

박명이 발생하지 않을 때 `sun.sunset = None` → `"sunset": null`.

### 6.3 숫자 정밀도

- `alt`, `az`: float, 소수 그대로 (반올림 안 함). 프론트엔드에서 `toFixed(1)` 처리.
- `score`: `round(*10, 2)` (UI 표시 일관성)
- `visibility_pct`, `altitude_score`, `star_count_score`: 응답에 노출 안 함 (선택 노출 가능)

---

## 7. 에러 처리

### 7.1 HTTP 상태 코드 매핑

| 시나리오 | 상태 | 응답 본문 |
|---|---|---|
| 정상 | 200 | 성공 응답 |
| Pydantic 검증 실패 | 422 | FastAPI 기본 (`detail`) |
| 별자리 코드 미발견 | 404 | `{"detail": "Constellation 'XXX' not found"}` |
| 서버 내부 에러 | 500 | `{"detail": "Internal server error"}` (스택 노출 안 함) |

### 7.2 예외 → HTTP 변환

- `KeyError` for unknown constellation in provider → 404
- `ValueError` from astronomy → 500 (방어적 — 정상 입력에선 발생 안 함)
- 그 외 모두 → FastAPI 기본 500 핸들러

---

## 8. CORS 정책 (US-10.1)

```python
ALLOWED_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]
ALLOWED_METHODS = ["GET", "POST", "OPTIONS"]
ALLOWED_HEADERS = ["Content-Type"]
```

- 인증 헤더 없음 (NFR-6 single user)
- credentials = false

---

## 9. 데이터 무결성 / 메모리 정책 (NFR-3)

### 9.1 시작 시 1회 로드

`DataLoader.__init__`에서 CSV/JSON을 1회 읽고 메모리에 보관. `get_stars()`, `get_constellations()`는 동일 객체를 반환.

### 9.2 불변성

`DataLoader.get_stars()`는 **DataFrame을 직접 반환**하나, 호출자(`VisibilityService.compute`)는 `df.copy()`로 사본을 만들어 alt/az 컬럼을 추가. 원본 DataLoader의 DataFrame은 변경되지 않음.

### 9.3 동시 요청 안전성

DataFrame은 read-only로 사용되므로 동시 요청에서 race condition 없음 (단일 사용자 가정 외에도 안전).

---

## 10. 검증 시나리오 (SPEC § 12)

| § 12 # | 시나리오 | 검증 매핑 |
|---|---|---|
| 1 | 서울 6/6 21:30 KST Bortle 7 → 큰곰자리 북 60° | `test_api.py::test_seoul_june_top3_includes_uma` |
| 2 | Bortle 1→9 → 별 개수 ~9000 → ~200 | `test_api.py::test_bortle_filtering_monotonic` |
| 3 | 일몰 ≈ 19:48 KST | `test_api.py::test_sun_info_seoul_june` (응답에 `sun.sunset` 포함 확인) |
| 4 | 천문 박명 종료 ≈ 21:28 KST | 동일 (Unit 1에서 검증된 값을 응답에 그대로 노출) |
| 5 | 보름달 illumination ≈ 100% | `test_api.py::test_moon_full_via_api` |
| 6 | 6월 서울 오리온자리 미포함 | `test_api.py::test_seoul_june_no_orion` |

---

## 11. 변경 영향

| 변경 | 영향받는 모듈 |
|---|---|
| Bortle 매핑 변경 | `services/visibility.py` |
| 점수 가중치 변경 | `services/recommendation.py` |
| 별자리 ≥2 규칙 변경 | `services/visibility.py` (가능성 낮음) |
| API 스키마 변경 | `models/*` + `routers/*` + (Frontend `types/api.ts` 동기화 필요) |
| CORS origins 추가 | `main.py` |
| 데이터 파일 경로 변경 | `main.py` 또는 환경 변수 |
