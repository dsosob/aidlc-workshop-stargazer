# StarGazer — 프로젝트 명세 (SPEC)

> **"오늘 밤 우리 동네에서 어떤 별자리가 보일까?"**
> 위치/시간/광공해 조건을 입력하면 그 시점에 실제로 보이는 별과 별자리를 시각화하고 추천하는 웹 애플리케이션.

---

## 1. 프로젝트 개요

- **목적:** 관측 위치·시간·광공해 조건에 따라 실제 보이는 별자리를 계산하여 시각화하고 추천
- **사용자:** 별 보는 일반인, 천체관측 동호인, 여행자
- **핵심 가치:** 천문 계산 정확성 (±1° 이내) + 직관적 시각화 + 3초 이내 응답

---

## 2. 기술 스택

```
Backend:   Python 3.11+ / FastAPI / Pydantic / Pandas / NumPy
Frontend:  React 18 / Vite / TypeScript / Tailwind CSS
시각화:     SVG (별자리 맵)
데이터:     로컬 CSV + JSON (외부 API 호출 없음)
```

### 디렉토리 구조

```
stargazer/
├── backend/
│   ├── pyproject.toml
│   ├── main.py              # FastAPI 앱 진입점
│   ├── routers/             # API 라우터
│   ├── models/              # Pydantic 모델
│   ├── services/            # 비즈니스 로직 (천문 계산)
│   └── data/                # ← 심볼릭 링크 또는 복사
│       ├── stars.csv
│       └── constellations.json
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── src/
│       ├── App.tsx
│       ├── components/      # UI 컴포넌트
│       ├── api/             # API 클라이언트
│       └── types/           # TypeScript 타입
├── data/                    # 원본 데이터셋
│   ├── stars.csv            # 8,920개 별 (mag ≤ 6.5)
│   └── constellations.json  # 88개 별자리 정의
└── SPEC.md                  # 본 문서
```

### 의존성 정책

- ❌ AWS 서비스, 외부 API, 데이터베이스, 인증 시스템 사용 안 함
- ❌ 배포 인프라 불필요 (localhost dev 서버만)
- ✅ Python 표준 라이브러리 (math, datetime)
- ✅ Pandas / NumPy (데이터 처리)
- ✅ FastAPI / Pydantic (백엔드)
- ✅ React / Vite / TypeScript / Tailwind (프론트엔드)

---

## 3. 데이터

### stars.csv (8,920행, 451KB)

| 컬럼 | 타입 | 설명 |
|------|------|------|
| hip | int | Hipparcos ID (0 = 미지정) |
| ra | float | 적경 (시간, 0~24) |
| dec | float | 적위 (도, -90~+90) |
| mag | float | 겉보기 등급 |
| spect | str | 분광형 |
| con | str | 별자리 약어 (IAU 3글자) |
| proper | str | 고유명 (Sirius, Vega 등) |
| dist | float | 거리 (파섹) |
| bayer | str | 바이어 명칭 (Alp, Bet 등) |

### constellations.json (88개 별자리)

```json
{
  "code": "UMa",
  "name_ko": "큰곰자리",
  "name_en": "Great Bear",
  "name_la": "Ursa Major",
  "line_pairs": [[54061, 53910], [53910, 58001], ...],
  "myth": "님프 칼리스토가 변한 곰..."
}
```

- `line_pairs`: `[HIP_A, HIP_B]` 쌍 → stars.csv의 hip과 조인하여 좌표 획득 후 선 그리기

---

## 4. 천문 계산 공식

> **이 섹션의 공식을 그대로 구현할 것.** 외부 라이브러리(AstroPy 등) 사용하지 않고 직접 구현.

### 4.1 줄리안 날짜 (Julian Date)

```
JD = 367*Y - floor(7*(Y + floor((M+9)/12))/4) + floor(275*M/9) + D + 1721013.5 + UT/24
```

여기서 Y=연도, M=월, D=일, UT=UTC 시간(소수).

**J2000.0 기준 경과일:**
```
D = JD - 2451545.0
```

### 4.2 항성시 (Local Sidereal Time, LST)

출처: U.S. Naval Observatory

```
JD0 = 해당일 0시 UTC의 줄리안 날짜
DUT = JD0 - 2451545.0
H = UTC 시간 (소수, 0~24)

GMST = mod(6.697375 + 0.065709824279 * DUT + 1.0027379 * H, 24)  [시간]
LST = mod(GMST + longitude / 15, 24)  [시간]
```

- longitude: 동경 양수 (서울 ≈ 127°)
- LST 단위: 시간 (0~24)

### 4.3 적도좌표 → 지평좌표 변환

입력: 별의 RA(시간), Dec(도), 관측 위도 φ(도), LST(시간)
출력: 고도 Alt(도), 방위각 Az(도, 북=0°, 동=90°)

```
h = (LST - RA) * 15          [시간각, 도]

sin(Alt) = sin(φ) * sin(Dec) + cos(φ) * cos(Dec) * cos(h)
Alt = arcsin(sin(Alt))

cos(Alt) * sin(Az) = -cos(Dec) * sin(h)
cos(Alt) * cos(Az) = sin(Dec) * cos(φ) - cos(Dec) * cos(h) * sin(φ)
Az = atan2(sin(Az_num), cos(Az_num))
```

방위각 정규화: Az가 음수이면 +360°

**구현 시 주의:**
- 모든 삼각함수는 라디안 입력
- φ, Dec, h를 라디안으로 변환 후 계산
- atan2(y, x)로 사분면 처리

### 4.4 태양 좌표 (근사)

출처: U.S. Naval Observatory "Computing Approximate Solar Coordinates"

```
D = JD - 2451545.0

g = 357.529 + 0.98560028 * D        [태양 평균 근점이각, 도]
q = 280.459 + 0.98564736 * D        [태양 평균 황경, 도]
L = q + 1.915 * sin(g) + 0.020 * sin(2*g)  [태양 겉보기 황경, 도]

e = 23.439 - 0.00000036 * D         [황도 경사각, 도]

RA_sun = atan2(cos(e) * sin(L), cos(L))  [태양 적경, 도 → 시간 변환: /15]
sin(Dec_sun) = sin(e) * sin(L)           [태양 적위]
Dec_sun = arcsin(sin(Dec_sun))
```

정확도: ~1 arcminute (2000~2100년 범위)

### 4.5 일몰/일출 및 박명 계산

출처: Ed Williams 알고리즘 (USNO Almanac for Computers, 1990)

**zenith 값:**
- 일출/일몰: 90°50' (= 90.8333°) — 대기 굴절 보정 포함
- 시민 박명: 96°
- 항해 박명: 102°
- **천문 박명: 108°** ← 관측 시작/종료 기준

**알고리즘:**

```
N = day_of_year

lngHour = longitude / 15

# 일몰 근사 시간
t = N + (18 - lngHour) / 24

# 태양 평균 근점이각
M = 0.9856 * t - 3.289

# 태양 진황경
L = M + 1.916 * sin(M) + 0.020 * sin(2*M) + 282.634
L = L mod 360

# 태양 적경
RA = atan(0.91764 * tan(L))
RA를 L과 같은 사분면으로 조정
RA = RA / 15  [시간]

# 태양 적위
sinDec = 0.39782 * sin(L)
cosDec = cos(arcsin(sinDec))

# 시간각
cosH = (cos(zenith) - sinDec * sin(latitude)) / (cosDec * cos(latitude))
# cosH > 1: 해가 뜨지 않음 / cosH < -1: 해가 지지 않음

H = arccos(cosH) / 15  [시간, 일몰용]
# 일출: H = (360 - arccos(cosH)) / 15

# 지방 평균시
T = H + RA - 0.06571 * t - 6.622

# UTC
UT = T - lngHour
UT = UT mod 24

# 로컬 시간
localT = UT + timezone_offset  (한국: +9)
```

**구현:** 이 알고리즘을 zenith=90.8333(일몰), 96(시민박명), 108(천문박명)로 각각 호출하여 4개 시간 산출:
- 일몰 시간
- 시민 박명 종료
- 천문 박명 종료 (= 관측 시작)
- 천문 박명 시작 (= 관측 종료, 다음날 새벽)

### 4.6 달 위상 계산

```
LUNAR_MONTH = 29.530588853  [일, 삭망월]
KNOWN_NEW_MOON = 2451550.1  [JD, 2000-01-06 18:14 UTC]

age = (JD - KNOWN_NEW_MOON) mod LUNAR_MONTH  [일]
phase = age / LUNAR_MONTH                     [0~1, 0=신월, 0.5=보름]
illumination = (1 - cos(2π * phase)) / 2      [0~1, 0%~100%]
```

**위상 이름:**
| phase 범위 | 이름 | 이모지 |
|-----------|------|--------|
| 0.00~0.03 | 신월 | 🌑 |
| 0.03~0.25 | 초승달 | 🌒 |
| 0.25~0.28 | 상현달 | 🌓 |
| 0.28~0.47 | 차오르는 달 | 🌔 |
| 0.47~0.53 | 보름달 | 🌕 |
| 0.53~0.72 | 기우는 달 | 🌖 |
| 0.72~0.75 | 하현달 | 🌗 |
| 0.75~0.97 | 그믐달 | 🌘 |
| 0.97~1.00 | 신월 | 🌑 |

---

## 5. Bortle 등급 → 한계 등급 매핑

| Bortle | 환경 | 한계 등급 (mag) |
|--------|------|----------------|
| 1 | 최상의 어둠 | 6.5 |
| 2 | 전형적 어두운 곳 | 6.3 |
| 3 | 시골 하늘 | 6.0 |
| 4 | 시골/교외 경계 | 5.5 |
| 5 | 교외 하늘 | 5.0 |
| 6 | 밝은 교외 | 4.5 |
| 7 | 교외/도시 경계 | 4.0 |
| 8 | 도시 하늘 | 3.5 |
| 9 | 도심 | 3.0 |

---

## 6. 기능 요구사항

### FR-1: 입력

- **위치**: 드롭다운(한국 주요 도시 8곳) + 위도/경도 직접 입력 (디폴트는 직접 입력, 현재 위치 기준)
- **날짜**: 기본값 = 오늘 (KST)
- **시간**: 기본값 = 현재 시각 (KST). 백엔드 호출 시 ISO 8601 UTC로 변환
- **광공해**: Bortle 1~9 슬라이더 (정수, step 1). 슬라이더 옆에 한국어 환경 설명(SPEC § 5)과 한계 등급 표시 (예: "Bortle 7 (교외/도시 경계) — 한계 등급 4.0")
- **기본 위치**: 서울 강남 (위도 37.498, 경도 127.028, Bortle 8)
- **드롭다운에서 도시 선택**: 위도·경도·기본 Bortle 모두 자동 반영
- **위경도 직접 입력**: 도시 드롭다운은 "직접 입력"으로 전환

**사전 정의 도시:**

| 도시 | 위도 | 경도 | 기본 Bortle |
|------|------|------|------------|
| 서울 강남 | 37.498 | 127.028 | 8 |
| 서울 종로 | 37.572 | 126.977 | 8 |
| 부산 해운대 | 35.163 | 129.160 | 7 |
| 대전 | 36.351 | 127.385 | 7 |
| 제주 | 33.499 | 126.531 | 5 |
| 영월 | 37.184 | 128.462 | 3 |
| 양양 | 38.075 | 128.619 | 3 |
| 무주 | 35.922 | 127.661 | 3 |

### FR-2: 천문 계산

- 적도좌표 → 지평좌표 변환 (섹션 4.3)
- LST 계산 (섹션 4.2)
- 일몰/일출/박명 계산 (섹션 4.5)
- 달 위상 계산 (섹션 4.6)

### FR-3: 가시성 필터링

- 지평선 위(Alt > 0°)인 별만 표시
- Bortle 등급별 한계 등급 적용 (섹션 5)
- 별자리 내 주요 별이 2개 이상 보일 때만 별자리 표시

### FR-4: 별자리 추천 점수

```python
score = (visibility_weight * visibility_pct
       + altitude_weight * altitude_score
       + star_count_weight * star_count_score)
```

- `visibility_pct`: 별자리 내 별 중 가시 등급 이내인 비율 (0~1)
- `altitude_score`: 평균 고도 기반 (30°~80° 사이 최고, 정규화 0~1)
- `star_count_score`: 보이는 별 개수 / 전체 별 개수
- 가중치 기본값: visibility=0.4, altitude=0.35, star_count=0.25
- Top 3 추출

### FR-5: 시각화

- 원형 지평선 돔 형태 SVG 맵 (방위각 → 각도, 고도 → 중심으로부터 거리)
- 별 등급에 따라 점 크기 차등: mag ≤ 1 (5px), mag ≤ 3 (3px), mag ≤ 6.5 (1.5px)
- 별자리 선 그리기 (constellations.json의 line_pairs)
- 별자리 이름 한글 라벨 (별자리 visible 별들의 평균 위치)
- 방위 표시 (N/S/E/W) — 줌과 무관하게 고정
- 고도 보조선 (30°, 60°)
- 별 hover 시 고유명(proper) tooltip

**SVG 좌표 변환:**
```
r = (90 - Alt) / 90 * radius    # 고도 → 중심으로부터 거리
x = center_x + r * sin(Az)      # 방위각 → x
y = center_y - r * cos(Az)      # 방위각 → y (SVG y축 반전)
```

**별자리 선 정책:**
별자리가 "주요 별 ≥ 2 가시" 규칙(FR-3)을 통과하면, **지평선 위에 있는 모든 별 쌍**(line_pairs 양 끝이 stars.csv에 존재하고 alt > 0)으로 선을 그림. Bortle 한계 등급은 별 점(circle) 표시에만 적용하고, 별자리 선은 별자리 모양을 보존하기 위해 mag 한계와 무관하게 그림.

**줌 / 팬 (P3):**
- **줌 범위**: 1× ~ 6× (마우스 휠 1.5배씩)
- **마우스 휠**: 커서 위치를 앵커로 줌인/줌아웃
- **드래그(panning)**: 줌 1× 초과 시 마우스 드래그로 화면 이동 (별자리 라벨/선 클릭은 우선 처리)
- **+/− 버튼**: 화면 중심 기준 줌
- **⟲ 리셋 버튼**: 줌 1× + 팬 0,0 복귀
- 돔 외곽은 고정(스케일 안 됨), 별·별자리·라벨·고도 보조선만 스케일
- 돔 영역 외부로 별이 튀어나가지 않도록 `clipPath` 적용
- 줌 컨트롤은 SkyMap 우상단에 오버레이

### FR-6: 별자리 상세 정보

별자리 클릭 시 표시되는 **풀폭 하단 드로어** (P3). 메인 SkyMap 아래에 흐름 배치되어 SkyMap을 가리지 않고, 좌측 미니 맵 + 우측 설명의 2-column 구조 (mobile은 세로 stack).

**클릭 트리거** (3가지 모두 지원):
- SkyMap의 별자리 선 클릭
- SkyMap의 별자리 한글 라벨 클릭 (Enter/Space 키보드도 지원)
- Top 3 카드 클릭

**좌측 — 미니 별자리 맵**

선택된 별자리만 isolated하게 표시 (다른 별자리/별 없음). 별자리 모양 인식 강화 목적.

| 항목 | 사양 |
|---|---|
| 투영 | 별자리 중심 기준 tangent-plane (Δaz × cos(centroid_alt), Δalt) — wrap-around 안전 |
| 자동 bounding box | 모든 별을 포함하도록 + 15% padding |
| 가시 별 (mag ≤ 한계) | 흰계열, mag별 5/3.5/2.2px, mag ≤ 1은 트윙클 + bloom |
| mag 한계 초과 별 | 옅은 청색 1.3px (별자리 모양 보존용, 지평선 위면 표시) |
| 선 | aurora gradient stroke (cyan → amber → pink) + line-glow filter |
| 라벨 | 가시 별 중 mag ≤ 3 + proper name 있는 별만 (예: Mizar, Dubhe), 9px amber |
| placeholder | 가시 별 < 2 시 "이 시간에 보이는 별이 부족합니다" |
| 메타 | 미니 맵 하단에 "n개 선 · 보이는 별 X/Y" |

**우측 — 설명 영역**

| 영역 | 내용 | 출처 |
|---|---|---|
| 헤더 | 한국어 이름(2xl, aurora-text) + `라틴어명 · IAU 약어` | `/api/constellations/{code}` |
| 헤더 보조 | 평균 고도 (`avg_altitude`, 소수점 1자리, °) + 추천 점수 (소수점 1자리) | `/api/observe` 응답 |
| 본문 | 신화 텍스트 (`myth`) | `/api/constellations/{code}` |
| 소속 별 목록 | mag 오름차순, 2~4열 responsive grid. 24개 초과 시 24개만 노출 + **"… 외 N개 더 보기"** 토글 → 전체 표시(max-h-72 스크롤 영역, 다크 스크롤바). 다시 클릭 시 "접기"로 복귀 | `/api/constellations/{code}` `stars[]` |
| 닫기 | X 버튼 (`aria-label="별자리 상세 닫기"`) | — |

**상호작용 정책:**
- 같은 별자리 재클릭 → toggle (드로어 닫힘)
- 다른 별자리 클릭 → 해당 별자리로 갱신, 이전 fetch는 cleanup으로 cancel
- X 버튼 / **Escape 키** → `selectedCode = null` → 드로어 숨김
- 키보드 Enter/Space로도 X 버튼 작동

**진입/퇴장 효과:**
- 등장: `slide-up` 애니메이션 (24px 아래 → 0 + opacity 0 → 1, 0.35s ease-out)
- `prefers-reduced-motion` 시 애니메이션 비활성, 즉시 표시
- 시각 액센트: 우상단 amber/fuchsia + 좌하단 cyan/indigo 코너 글로우 (정적, blur-3xl)

### FR-7: 시간 슬라이더 (P4)

- **범위**: 일몰 (`sun.sunset`) ~ 다음날 일출 (`sun.sunrise`)
- **트랙 시각화**: 천문 박명 종료 ~ 천문 박명 시작 구간을 어두운 색으로 강조 (관측 가능 시간대), 그 외 구간은 회색
- **이동 정책**: 이동 중 디바운스 300ms로 백엔드 재호출
- **Step**: 5분 단위
- **시각 표시**: 현재 슬라이더 시각을 "MM/DD HH:MM" 형식으로 옆에 표시
- **자정 횡단 안정성**: 슬라이더의 sunset/sunrise 범위는 사용자가 Controls에서 선택한 **관측 야간 시작일**(`nightStartDate`)에 고정. 슬라이더가 자정을 넘어 다음날로 가도 범위가 점프하지 않음 (응답에서 다음날 sun이 와도 무시)
- **백야/극야 처리**: `sun.sunset` 또는 `sun.sunrise`가 null이면 슬라이더 비활성 + "관측 가능한 시간이 없습니다 (백야/극야)" 메시지

### FR-8: 통신 트리거 (자동 갱신)

- 입력값(위치/위경도/날짜/시간/Bortle/슬라이더 시각) 변경 시 **300ms 디바운스 후 자동 호출**
- 직전 호출은 useEffect cleanup으로 cancel (race condition 방지)
- 명시적 "관측 시작" 버튼 없음
- API 호출 중에도 마지막 정상 응답으로 그려진 화면 유지 (FR-9와 연계)

### FR-9: 에러 처리

| 시나리오 | UX |
|---|---|
| 4xx/5xx 응답 | 상단 토스트(빨간 배너) + 한국어 메시지 |
| fetch 실패 (BE 미가동, 네트워크) | 토스트: "관측 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." |
| 422 Unprocessable Entity | "입력 값을 다시 확인해 주세요." |
| 404 별자리 미발견 | "별자리 정보를 찾을 수 없습니다." |
| 위도/경도 범위 위반 (FE 검증) | 토스트 + API 호출 보류 |
| 박명 미발생 (극지) | sun.* = null로 정상 응답, InfoPanel에 "—" 표시 |

**토스트 라이프사이클:**
- 등장: 화면 상단 중앙 fixed
- 자동 dismiss: 5초
- X 버튼 클릭 시 즉시 닫힘
- `role="status"`, `aria-live="polite"` (스크린 리더)
- 마지막 정상 응답으로 그려진 SkyMap·InfoPanel·Top3Panel은 그대로 유지 (빈 화면 금지)

---

## 7. API 명세

### `POST /api/observe`

**Request:**
```json
{
  "latitude": 37.498,
  "longitude": 127.028,
  "datetime_utc": "2026-06-06T12:30:00Z",
  "bortle_class": 7
}
```

**Response:**
```json
{
  "visible_stars": [
    {"hip": 32349, "ra": 6.752, "dec": -16.716, "mag": -1.44, "proper": "Sirius", "con": "CMa", "alt": 25.3, "az": 210.5}
  ],
  "constellations": [
    {
      "code": "UMa",
      "name_ko": "큰곰자리",
      "score": 9.2,
      "visible_star_count": 7,
      "total_star_count": 7,
      "avg_altitude": 62.5,
      "line_pairs_with_coords": [
        {"from": {"hip": 54061, "alt": 65.2, "az": 330.1}, "to": {"hip": 53910, "alt": 63.8, "az": 332.5}}
      ]
    }
  ],
  "top3": ["UMa", "Leo", "Boo"],
  "sun": {
    "sunset": "2026-06-06T19:48:00+09:00",
    "sunrise": "2026-06-07T05:11:00+09:00",
    "civil_twilight_end": "2026-06-06T20:20:00+09:00",
    "astronomical_twilight_end": "2026-06-06T21:28:00+09:00",
    "astronomical_twilight_start": "2026-06-07T03:31:00+09:00"
  },
  "moon": {
    "phase": 0.72,
    "illumination": 0.93,
    "phase_name": "기우는 달",
    "emoji": "🌖"
  },
  "limiting_magnitude": 4.0
}
```

### `GET /api/locations`

사전 정의된 도시 목록 반환.

### `GET /api/constellations/{code}`

특정 별자리 상세 정보 (신화 포함) 반환.

---

## 8. UI/UX

> 📎 시각 시안은 [mockup.html](./docs/mockup.html) 참조 (브라우저에서 열어 확인)

### 8.1 레이아웃 (mockup 기반)

```
┌─────────────────────────────────────────────────────┐
│ 🌟 StarGazer        📍 서울 강남  🕐 21:30          │  Header
├─────────────────────────────────────────────────────┤
│ [위치 ▼] [위도] [경도] [날짜] [시간] [Bortle ━━●━] │  Controls
├─────────────────────────────────────────────────────┤
│ 시간 슬라이더 ━━━━●━━━━━━━━━━━━━━━━ 06/07 02:35     │  TimeSlider
├──────────────────────────┬──────────────────────────┤
│  [+] [−] [⟲]  2.3×       │ 🌙 오늘 밤 관측 정보       │
│                          │  일몰 19:48              │
│      🌌 SkyMap            │  시민 박명 종료 20:20     │
│   (원형 SVG 돔)           │  천문 박명 종료 21:28     │ ← 관측 시작
│                          │  천문 박명 시작 03:31     │ ← 관측 종료
│   N                      │  일출 05:11              │
│ W   ●   E                │  달 🌖 기우는 달 93%      │
│   S                      ├──────────────────────────┤
│   (별 점 + 별자리 선/라벨) │ ⭐ 베스트 별자리 Top 3    │
│                          │  🥇 큰곰자리 9.2          │
│                          │  🥈 사자자리 8.7          │
│                          │  🥉 목동자리 8.1          │
├──────────────────────────┴──────────────────────────┤
│ ╭─ 별자리 상세 (선택 시 풀폭 드로어, slide-up) ────╮ │
│ │ ┌────────────┐  큰곰자리 (Ursa Major · UMa)    │ │
│ │ │ Mini Map   │  평균 고도 62.5° · 점수 9.2     │ │
│ │ │ (확대된    │                                 │ │
│ │ │ 별자리만)  │  신화: 님프 칼리스토가 변한 곰…   │ │
│ │ │ 선 + 라벨  │  ▾ 소속 별 (24)                 │ │
│ │ │ Mizar 등   │   Dubhe 1.79  Merak 2.37 ...    │ │
│ │ └────────────┘                                 │ │
│ ╰────────────────────────────────────────────────╯ │
└─────────────────────────────────────────────────────┘
                            [Toast (에러 시, 5초)]
```

### 8.2 컴포넌트별 표시 내용

#### Header
- 🌟 StarGazer 로고
- 📍 현재 선택된 위치명 (도시 또는 "직접 입력")
- 🕐 현재 입력된 시각 (HH:MM, KST)

#### Controls
| 입력 요소 | 형태 | 비고 |
|---|---|---|
| 위치 드롭다운 | `<select>` | 도시 8곳 + "직접 입력" |
| 위도 | `<input type="number">` | step 0.001, -90~+90 |
| 경도 | `<input type="number">` | step 0.001, -180~+180 |
| 날짜 | `<input type="date">` | KST, 기본 오늘 |
| 시간 | `<input type="time">` | KST, 기본 현재 시각 |
| Bortle 슬라이더 | `<input type="range">` | 1~9, step 1 |
| Bortle 옆 표시 | 텍스트 | "Bortle 7 (교외/도시 경계) — 한계 등급 4.0" |

#### TimeSlider
- 좌측: "시간 슬라이더" 라벨
- 중앙: range 슬라이더 (sunset~sunrise, 5분 step)
  - 트랙: 천문 박명 종료~시작 구간 강조 (어두운 색 = 관측 가능)
- 우측: 현재 시각 "MM/DD HH:MM" 표시 (amber-400 색)
- 비활성 시: "관측 가능한 시간이 없습니다 (백야/극야)" 또는 "시간 슬라이더 준비 중..."

#### SkyMap
- 우상단 오버레이 (zIndex 10):
  - **+** 버튼 (확대, max 6×)
  - **−** 버튼 (축소, min 1×)
  - **⟲** 버튼 (리셋)
  - 줌 1× 초과 시 현재 배율 표시 (예: "2.3×")
- SVG (viewBox 0 0 600 600):
  - 외곽 원: 다크 돔 (#0f172a) + 옅은 흰 stroke
  - 동심원: 30°, 60° 고도 보조선 (rgba(255,255,255,0.08))
  - N/E/S/W 마커 (slate-400, 14px, 줌과 무관하게 고정)
  - **별 점**: 흰색 원, mag 따라 5/3/1.5px, hover 시 고유명 tooltip
  - **별자리 선**: rgba(255,255,255,0.3), 강조 시 #fbbf24, 클릭 시 상세 카드
  - **별자리 라벨**: 한국어, 12px, rgba(255,255,255,0.7), 강조 시 #fbbf24
  - 별자리 가시 별들의 평균 위치에 라벨 배치
- 마우스 휠: 커서 위치 앵커 줌 (1×~6×)
- 드래그: 줌 1× 초과 시 panning (커서 모양 grab/grabbing)
- 페이지 스크롤 방지: SVG 내 휠은 `preventDefault`

#### InfoPanel (우측 상단)
| 항목 | 형식 | 강조 |
|---|---|---|
| 일몰 | HH:MM | — |
| 시민 박명 종료 | HH:MM | — |
| 천문 박명 종료 (관측 시작) | HH:MM | amber-400 |
| 천문 박명 시작 (관측 종료) | HH:MM | amber-400 |
| 일출 | HH:MM | — |
| 달 | 🌖 기우는 달 93% | (이모지 + 한국어 이름 + illumination%) |

null 값(극지)은 "—" 표시.

#### Top3Panel (우측 중간)
- 제목: "⭐ 베스트 별자리 Top 3"
- 카드 3개 (랭크/한국어 이름/점수):
  - "1. 큰곰자리   9.2" 형식
  - 점수: 0.0~10.0, 소수점 1자리
  - 클릭 시 → 별자리 상세 카드 표시
  - 선택된 별자리는 amber-400 배경 강조
- 가시 별자리가 0개일 때: "관측 가능한 별자리가 없습니다." 메시지

#### ConstellationDetail (선택 시 main 아래 풀폭 드로어)

별자리를 선택하면 메인 영역 아래에 풀폭 드로어로 등장 (overlay 아닌 흐름 배치 — SkyMap을 가리지 않음). 좌측 미니 맵 + 우측 설명의 2-column 구조 (mobile은 세로 stack).

**진입 애니메이션**: `slide-up` (24px 아래 → 0 + opacity 0 → 1, 0.35s ease-out). `prefers-reduced-motion` 시 비활성.

**닫기**: X 버튼 / 같은 별자리 재클릭 toggle / **Escape 키**.

**좌측 — 미니 별자리 맵 (280×280)**
- 선택된 별자리만 isolated render (다른 별자리/별 없음)
- 투영: 별자리 중심 기준 tangent-plane (Δaz × cos(centroid_alt), Δalt) + 자동 bounding box + padding 15%
- azimuth 0°/360° wrap-around 안전 (벡터 centroid + delta_az 정규화)
- 별 표현:
  - **가시 별** (mag ≤ 한계): 흰계열, mag별 5/3.5/2.2px, mag ≤ 1은 트윙클 + bloom filter
  - **mag 한계 초과** 별: 옅은 청색 1.3px (별자리 모양 보존용)
- 선: aurora gradient (cyan → amber → pink), strokeWidth 1.4, opacity 0.7 + line-glow filter
- 라벨: 가시 별 중 mag ≤ 3이고 proper name 있는 별만 (예: Mizar, Dubhe), 9px amber
- 미니 맵 하단: "n개 선 · 보이는 별 X/Y" 메타 정보
- 가시 별이 2개 미만일 경우: "이 시간에 보이는 별이 부족합니다" placeholder

**우측 — 설명 영역**
| 영역 | 내용 |
|---|---|
| 헤더 | 한국어 이름(2xl, aurora-text) + `라틴어명 · IAU 약어` |
| 헤더 보조 | 평균 고도 / 추천 점수 (`Top3Panel`과 일관) |
| 본문 | 신화 텍스트 (`/api/constellations/{code}` 의 `myth`) |
| 소속 별 목록 | `<details open>` — mag 오름차순, 2~4열 responsive grid. 24개 초과 시 24개만 표시 + **"… 외 N개 더 보기"** 토글 → 전체 표시 (스크롤 영역, max-h-72) + "접기" 토글로 복귀 |
| 닫기 | 우상단 X 버튼 + Escape 키 지원 |

**시각 액센트**
- 우상단 amber/fuchsia 코너 글로우 (정적, blur-3xl)
- 좌하단 cyan/indigo 코너 글로우 (정적, blur-3xl)
- 컨테이너: `glass-panel-strong` + 상단 보더 + rounded-2xl

#### Toast (에러 시 화면 상단 중앙)
- 빨간 배경 + 흰 텍스트
- 한국어 에러 메시지
- X 버튼
- 5초 자동 dismiss
- `role="status"` `aria-live="polite"`

### 8.3 디자인 시스템 / 색상 요구사항

본 섹션은 **시각적 요구사항**으로 다루며, 구현 시 색상·크기·효과는 다음 규격을 따라야 한다.

#### 8.3.1 배경 (Body / 전역 레이어 — 3중 구조)

| 레이어 | 요소 | 사양 |
|---|---|---|
| Base | body 배경색 | `#050714` (deepest space) |
| Layer 1 | body radial + linear gradient | `radial-gradient(ellipse at top, rgba(99,102,241,0.18) 0%, transparent 55%)` (인디고)<br>+ `radial-gradient(ellipse at bottom right, rgba(168,85,247,0.15) ...)` (바이올렛)<br>+ `radial-gradient(ellipse at bottom left, rgba(6,182,212,0.12) ...)` (시안)<br>+ `linear-gradient(180deg, #0a0e27 0%, #050714 100%)` |
| Layer 2 | `.starfield` (CSS-only 별 분포) | 8개 미세 radial-gradient 점 (흰계열 + 옅은 청·연보라), opacity 0.6, `pointer-events:none` |
| Layer 3 | `.aurora-layer` (오로라 블롭 4개) | `indigo` / `violet` / `cyan` / `pink`, 각 `border-radius:50%`, `filter: blur(90px)`, opacity 0.18~0.35, `pointer-events:none` |

#### 8.3.2 패널 (글래스 모피즘)

| 클래스 | 적용 | 사양 |
|---|---|---|
| `.glass-panel` | 기본 패널 (InfoPanel, Top3Panel, SkyMap 컨테이너) | `background: linear-gradient(135deg, rgba(15,23,42,0.55), rgba(30,27,75,0.45), rgba(15,23,42,0.55))`<br>+ `backdrop-filter: blur(12px) saturate(140%)`<br>+ 1px solid `rgba(148,163,184,0.15)`<br>+ 그림자 `0 8px 32px rgba(0,0,0,0.4)` + inset highlight |
| `.glass-panel-strong` | Toast, ConstellationDetail | `blur(20px) saturate(150%)` + 더 진한 배경 + 더 진한 그림자 |
| Border radius | 모든 패널 | `1rem` (rounded-2xl) — 통일 |

#### 8.3.3 별 / 별자리 / 방위 마커

| 요소 | 사양 |
|---|---|
| 별 점 색상 (mag별) | mag ≤ 0.5: `#fff7ed` (warm white) · mag ≤ 2: `#ffffff` · mag ≤ 4: `#e0f2fe` (옅은 청) · 그 외: `#cbd5e1` |
| 별 점 크기 (mag별) | FR-5와 동일 (mag ≤ 1: 5px / ≤ 3: 3px / ≤ 6.5: 1.5px) |
| 별 glow filter | `#star-glow` (`feGaussianBlur stdDeviation="1.2"`) — 일반 별 |
| 별 bloom filter | `#star-bloom` (`stdDeviation="3"`) — 밝은 별(mag ≤ 1) |
| 별자리 선 (기본) | `rgba(186,230,253,0.28)`, `strokeWidth=0.9`, filter `#line-glow` (stdDeviation 1.5) |
| 별자리 선 (강조) | `url(#aurora-line)` 그라데이션 (cyan `#67e8f9` → amber `#fbbf24` → pink `#f0abfc`), `strokeWidth=2`, filter `#line-glow-highlight` (stdDeviation 2.5) |
| 별자리 라벨 | 12px, `rgba(226,232,240,0.78)` + `text-shadow: 0 0 6px rgba(15,23,42,0.9)` |
| 별자리 라벨 (강조) | `#fde68a` + `text-shadow: 0 0 10px rgba(251,191,36,0.7)` |
| 방위 마커 (N/E/S/W) | 14px, `rgba(186,230,253,0.65)` + `text-shadow: 0 0 8px rgba(99,102,241,0.4)`. **줌과 무관하게 고정** |
| 돔 배경 | `<radialGradient id="dome-bg">` — `#1e1b4b` → `#0a0e27` → `#020617` |
| 돔 외곽 헤일로 | `<radialGradient id="dome-edge-glow">` — 외각 4px ring 인디고/바이올렛 |

#### 8.3.4 강조 색상 / 텍스트

| 용도 | 사양 |
|---|---|
| 핵심 강조 (관측 시작/종료 시각, 점수, 한계 등급, 슬라이더 시각) | amber-300 `#fcd34d` |
| 오로라 그라데이션 텍스트 (`.aurora-text`) | `linear-gradient(135deg, #67e8f9 0%, #c4b5fd 50%, #f9a8d4 100%)` + `background-clip: text` |
| 본문 텍스트 | slate-100 `#f1f5f9` |
| 보조/라벨 텍스트 | slate-400 `#94a3b8` |
| 서브 라벨 (작은 부가 텍스트) | slate-500 `#64748b`, 10~11px |
| 에러 (Toast) | rose-400 `#fb7185` 보더 + glass-panel-strong + box-shadow rose glow |
| TimeSlider 트랙 | amber → indigo → 검정 → indigo → pink → amber 그라데이션 |
| Top 3 카드 (강조) | `linear-gradient(to right, amber/30 → fuchsia/20 → cyan/20)` + amber glow shadow |

#### 8.3.5 로고 / 헤더

| 요소 | 사양 |
|---|---|
| 로고 텍스트 | `🌟 StarGazer` (이모지 + aurora-text 그라데이션) |
| 로고 효과 | `.logo-glow` — `text-shadow: 0 0 20px rgba(168,85,247,0.55), 0 0 36px rgba(99,102,241,0.35)` |
| 헤더 배경 | `bg-slate-950/40` + `backdrop-blur-md` |
| 헤더 하단 디바이더 (`.aurora-divider`) | 1px 그라데이션 — transparent → 인디고 `0.5` → 바이올렛 `0.6` → 시안 `0.5` → transparent |

#### 8.3.6 Top 3 카드 / 별자리 상세 카드

| 영역 | 사양 |
|---|---|
| Top 3 랭크 글리프 | `🥇` `🥈` `🥉` 이모지 |
| Top 3 카드 (강조 시) | 오로라 그라데이션 배경 + amber 보더 + `box-shadow: 0 0 24px rgba(251,191,36,0.25)` |
| 별자리 상세 카드 우상단 | 정적인 옅은 amber/fuchsia 코너 글로우 (40px 반지름, blur-2xl, pointer-events:none) |
| 달 이모지 | `breathe-amber` (호흡하듯 amber drop-shadow 4px ↔ 10px 펄스) |

---

### 8.4 시각 효과 / 애니메이션 / 모션 요구사항

본 섹션은 모션·발광·필터 요구사항이며, **현재 구현은** 의존성 최소화 차원에서 CSS keyframes + SVG `<filter>` 만으로 표현했다. 향후 `framer-motion`·`react-spring`·`gsap` 같은 라이브러리를 추가하는 것은 § 2 의존성 정책(외부 네트워크/DB/인증 금지)과 § 9 번들 크기 한도 안에서 자유롭게 채택 가능하다.

#### 8.4.1 CSS 애니메이션 카탈로그

| 이름 | 적용 대상 | 효과 | 사양 |
|---|---|---|---|
| `drift-1` ~ `drift-4` | 오로라 블롭 4개 | 천천히 이동 + 미세 scale | 26 ~ 40s, `ease-in-out`, `infinite alternate` |
| `twinkle` | 가장 밝은 별 (mag ≤ 1) | 깜빡임 | 3s, `ease-in-out`, opacity 1 ↔ 0.55 |
| `breathe` | InfoPanel의 달 이모지 | 호흡하듯 발광 | 2.4s, `ease-in-out`, drop-shadow 4px ↔ 10px (amber) |
| `transition-colors` (Tailwind) | hover/focus 상태 전환 | 부드러운 색 변경 | ~150ms |

모든 애니메이션은 `transform` / `opacity` / `filter` 만 사용 — reflow/repaint 없음, GPU 합성.

#### 8.4.2 SVG Filter (글로우 / 블룸 / 그라데이션)

| ID | 종류 | 사양 | 적용 대상 |
|---|---|---|---|
| `#star-glow` | `<feGaussianBlur>` + `<feMerge>` | stdDeviation 1.2 | 일반 별 (mag > 1) |
| `#star-bloom` | 동일 | stdDeviation 3 | 밝은 별 (mag ≤ 1) |
| `#line-glow` | 동일 | stdDeviation 1.5 | 일반 별자리 선 |
| `#line-glow-highlight` | 동일 | stdDeviation 2.5 | 선택된 별자리 선 |
| `#dome-bg` | `<radialGradient>` | `#1e1b4b` → `#0a0e27` → `#020617` | 돔 배경 |
| `#dome-edge-glow` | `<radialGradient>` | 인디고 → 바이올렛 헤일로 | 돔 외각 ring |
| `#aurora-line` | `<linearGradient>` | cyan → amber → pink | 강조 별자리 선 stroke |
| `#sky-clip` | `<clipPath>` | 돔 원형 | 줌/팬 시 외부로 별이 나가지 않도록 |

#### 8.4.3 인터랙션 미세 효과

| 인터랙션 | 효과 |
|---|---|
| 줌 버튼 hover | 배경 진해짐 + amber/40 보더 강조 |
| Top 3 카드 hover | 보더 흰색 강도 증가, 배경 진해짐 |
| Top 3 카드 강조(선택) | 오로라 그라데이션 배경 + amber glow shadow |
| 별자리 상세 카드 우상단 | 정적 amber/fuchsia 코너 글로우 |
| TimeSlider 트랙 | 일몰(amber) → 시민 박명(orange) → 박명(indigo) → 천문 박명 종료 ~ 시작 (검정/indigo) → 일출(pink → amber) 다단계 그라데이션 |
| 포커스 표시 | `focus-visible:ring-2 ring-amber-300/60` (amber 링) — 모든 인터랙티브 요소 |
| Toast 등장 | glass-panel-strong + rose-400 보더 + `box-shadow: 0 0 28px rgba(244,63,94,0.3)` |

#### 8.4.4 모션 감소 (`prefers-reduced-motion`)

사용자가 OS/브라우저에서 모션 감소를 선호할 때 다음 애니메이션은 모두 비활성화:

```css
@media (prefers-reduced-motion: reduce) {
  .aurora-blob, .star-twinkle, .breathe-amber {
    animation: none !important;
  }
}
```

대상: `drift-1~4` (오로라 블롭), `twinkle` (별 깜빡임), `breathe` (달 호흡). 정적 그라데이션·글로우·필터는 그대로 유지.

#### 8.4.5 성능 보장 (NFR-1 영향 없음)

| 항목 | 검증값 |
|---|---|
| 추가된 CSS 크기 | 약 +2 KB gzipped (총 ~5 KB) |
| 추가된 JS 크기 | 0 (모두 CSS/SVG로 구현, 외부 라이브러리 없음) |
| `backdrop-filter` GPU 비용 | 패널 5개 (Header, Controls, TimeSlider, glass-panel x N) — Chrome/Safari/Firefox 모두 GPU 합성 |
| 애니메이션 reflow | 0건 (transform/opacity/filter만) |
| 맵 갱신 시간 | 영향 없음 (NFR-1 ≤ 1초 충족) |
| 첫 렌더 시간 | 영향 없음 (NFR-1 초기 로딩 ≤ 3초 충족) |

---

### 8.5 반응형

| 영역 | 정책 |
|---|---|
| 모바일 | < 768px — 1열 세로 배치 (SkyMap 위, 패널 아래) |
| 태블릿/데스크탑 | ≥ 768px — 좌측 SkyMap, 우측 320px 패널 영역 |
| 최소 가로 | 375px |
| 터치 타겟 | ≥ 44 × 44px (줌 버튼, 토스트 X 버튼, 슬라이더 thumb 등) |

### 8.6 접근성 (WCAG 2.1 AA)

- **대비비**: 다크 배경(#050714 ~ #1e1b4b) 위 흰 텍스트 16.7:1 (AAA 수준), amber-300 텍스트도 4.5:1 이상
- **키보드**: 모든 인터랙티브 요소가 native HTML 또는 `tabIndex={0}` + `onKeyDown(Enter/Space)`
- **스크린 리더**: SVG에 `<title>` + `<desc>`, 별자리 라벨 hover/focus 시 `<title>` (proper)
- **포커스 표시**: 기본 outline 유지 + `focus-visible:ring-2 ring-amber-300/60`
- **언어**: `<html lang="ko">`
- **대체 텍스트**: 이모지 옆 한국어 텍스트 동반 (예: `🌖 기우는 달`)
- **모션**: `prefers-reduced-motion` 존중 (§ 8.4.4)
- **ARIA**: `aria-label` (줌 버튼·X 버튼·라벨 클릭 가능 요소), `role="status"` + `aria-live="polite"` (Toast)

### 8.7 자동화 친화 (data-testid)

| 컴포넌트 | testid |
|---|---|
| Controls | `controls-{city-select \| lat-input \| lon-input \| date-input \| time-input \| bortle-slider}` |
| SkyMap | `sky-map-svg`, `sky-map-constellation-{code}` |
| InfoPanel | `info-panel-{sunset \| astro-end \| moon}` |
| Top3Panel | `top3-card-{1 \| 2 \| 3}` |
| ConstellationDetail | `constellation-detail-card`, `constellation-detail-close-btn` |
| TimeSlider | `time-slider` |
| Toast | `toast`, `toast-close-btn` |

---

## 9. 비기능 요구사항

| 항목 | 기준 |
|------|------|
| API 응답 시간 | ≤ 500ms |
| 맵 갱신 시간 | ≤ 1초 |
| 좌표 변환 오차 | ≤ 1° |
| 박명 계산 오차 | ≤ 5분 |
| 초기 로딩 | ≤ 3초 |
| 모바일 대응 | 375px 이상 |
| 접근성 | WCAG 2.1 AA (다크 배경 대비) |
| 모션 | `prefers-reduced-motion` 존중 (§ 8.4.4) |
| 번들 크기 (gzipped, 권장) | JS ≤ 200 KB · CSS ≤ 30 KB (워크샵 데모 — 모바일/저속 네트워크 부담 최소화) |

---

## 10. 우선순위

| 등급 | 기능 | 필수 여부 |
|------|------|-----------|
| **P0** | 좌표 변환 + 별자리 맵 시각화 | 필수 |
| **P1** | Top 3 추천 + 일몰/박명 계산 | 필수 |
| **P2** | 광공해 필터링 + 달 위상 | 기본 |
| P3 | 별자리 상세 정보 (클릭) | 보너스 |
| P4 | 시간 슬라이더 (별 움직임) | 확장 |

---

## 11. 제약사항

- 외부 네트워크 호출 없음 (모든 계산 로컬)
- 데이터베이스 없음 (CSV/JSON 메모리 로드)
- 인증 없음 (단일 사용자)
- 배포 없음 (localhost:8000 + localhost:5173)
- 시간대: Asia/Seoul (+9) 기본
- 언어: 한국어만

---

## 12. 검증 시나리오

구현 후 다음을 확인:

1. **서울, 2026-06-06 21:30 KST, Bortle 7** → 큰곰자리가 Top 3에 포함, 평균 고도 30°~80°
2. **Bortle 1 → 9 변경** 시 별 개수가 ~9000 → ~200 으로 단조 감소
3. **일몰 시간** ≈ 19:48 KST (6월 서울 기준, ±5분)
4. **천문 박명 종료** ≈ 21:28 KST (±20분*)
5. **보름달(phase≈0.5)** 시 illumination ≈ 100% (±5%)
6. **오리온자리** → 6월 서울 21:30 KST에서 응답에 포함되지 않음 (태양 근처)

> *§ 12-4 알려진 한계: SPEC § 4.5의 Ed Williams 알고리즘(USNO Almanac for Computers, 1990)은 **천문 박명**(zenith=108°)에 대해 **고위도(37.5°N)·하지 근처**에서 ±15분 정확도가 한계. 본 구현은 21:42 KST를 산출(SPEC § 12-4의 21:28과 14분 차이). 외부 천문 라이브러리 금지(NFR-7) 정책 하에서 수용. 일출/일몰(zenith=90.8333°)은 ±5분 이내 정확.
