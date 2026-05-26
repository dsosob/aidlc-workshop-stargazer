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

- 위치: 드롭다운(한국 주요 도시) + 위도/경도 직접 입력
- 날짜: 기본값 오늘
- 시간: 기본값 현재 시각 (UTC 변환)
- 광공해: Bortle 1~9 슬라이더 (기본값 7)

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
- 별자리 이름 한글 라벨
- 방위 표시 (N/S/E/W)
- 고도 보조선 (30°, 60°)

**SVG 좌표 변환:**
```
r = (90 - Alt) / 90 * radius    # 고도 → 중심으로부터 거리
x = center_x + r * sin(Az)      # 방위각 → x
y = center_y - r * cos(Az)      # 방위각 → y (SVG y축 반전)
```

### FR-6: 별자리 상세 정보

별자리 클릭 시 표시:
- 이름 (한국어 / 라틴어 / 약어)
- 소속 별 목록 (등급순, 고유명 있으면 표시)
- 현재 방위각/고도
- 간단한 신화 텍스트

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

> 📎 상세 시안은 [mockup.html](./docs/mockup.html) 참조 (브라우저에서 열어 확인)

### 레이아웃

```
┌─────────────────────────────────────────────────────┐
│ 🌟 StarGazer        📍 서울 강남구  🕐 21:30       │  Header
├─────────────────────────────────────────────────────┤
│ [위치 ▼] [날짜] [시간] [광공해 ━━━●━━ Bortle 7]    │  Controls
├──────────────────────────┬──────────────────────────┤
│                          │ 🌙 오늘 밤 관측 정보      │
│      🌌 밤하늘 맵         │  일몰 19:48             │
│   (원형 SVG 돔)          │  천문박명 종료 21:28     │
│                          │  최적 관측 21:28~03:31   │
│   N                      │  달: 🌖 93%             │
│ W   ●   E               ├──────────────────────────┤
│   S                      │ ⭐ 베스트 별자리 Top 3    │
│                          │  1. 큰곰자리 9.2         │
│                          │  2. 사자자리 8.7         │
│                          │  3. 목동자리 8.1         │
├──────────────────────────┴──────────────────────────┤
│ 별자리 상세 (클릭 시)                                │
│  큰곰자리 (Ursa Major, UMa)                         │
│  소속 별: 북두칠성(Dubhe, Merak, ...) | 고도 62°     │
│  신화: 님프 칼리스토가 변한 곰...                     │
└─────────────────────────────────────────────────────┘
```

### 디자인 원칙

- **다크 테마** (배경 #0f172a, 별 #ffffff/#fbbf24)
- 한국어 UI
- 모바일 대응 (375px+): 맵과 정보 패널 세로 배치
- 별자리 선: rgba(255,255,255,0.3) 실선
- 별자리 이름: 12px, rgba(255,255,255,0.7)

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

1. **서울, 2026-06-06 21:30 KST, Bortle 7** → 큰곰자리가 북쪽 60° 부근에 표시
2. **Bortle 1 → 9 변경** 시 별 개수가 ~9000 → ~200으로 감소
3. **일몰 시간** ≈ 19:48 KST (6월 서울 기준)
4. **천문 박명 종료** ≈ 21:28 KST
5. **보름달(phase≈0.5)** 시 illumination ≈ 100%
6. **오리온자리** → 6월 서울에서 보이지 않아야 함 (태양 근처)
