# StarGazer — Requirements

> 📌 본 문서는 AI-DLC Inception Phase의 산출물입니다.
> **권위 있는(authoritative) 명세는 워크스페이스 루트의 [SPEC.md](../../../SPEC.md)** 입니다.
> 본 문서는 SPEC을 AI-DLC 프레임에 맞춰 정리하고, verification questions로 확정한 사항을 명시합니다.

---

## 1. Intent Analysis

| 항목 | 값 |
|---|---|
| **User Request** | "별자리 관측 플래너 앱을 만들거야. SPEC.md에 요구사항이 정리되어있어 이거 참고해서 시작하자" |
| **Request Type** | New Project (Greenfield) |
| **Initial Scope** | Multiple Components — Backend (FastAPI) + Frontend (React) + 데이터 레이어 (CSV/JSON) |
| **Initial Complexity** | Moderate — 천문 계산 정확성 + 시각화 + 다중 컴포넌트 |
| **Request Clarity** | Clear — SPEC.md에 기술 스택, 알고리즘 공식, API 스키마, UI 레이아웃, 비기능, 검증 시나리오 모두 명시됨 |
| **Requirements Depth** | **Standard** |

---

## 2. Project Summary

### 2.1 핵심 가치
> "오늘 밤 우리 동네에서 어떤 별자리가 보일까?"

위치/시간/광공해(Bortle 등급) 조건을 입력하면, 그 시점에 실제로 보이는 별과 별자리를 계산하여 SVG 돔 맵으로 시각화하고 Top 3 별자리를 추천하는 단일 사용자 웹 앱.

### 2.2 사용자
- 별 보는 일반인
- 천체관측 동호인
- 여행자 (관측 위치 결정용)

### 2.3 성공 기준
- 좌표 변환 오차 ≤ 1°
- 박명 계산 오차 ≤ 5분
- API 응답 ≤ 500 ms
- 맵 갱신 ≤ 1초
- SPEC § 12의 6개 검증 시나리오 모두 통과

---

## 3. Functional Requirements

### FR-1: 입력 컨트롤 (P0)
- **위치**: 한국 주요 도시 드롭다운(8곳) + 위도/경도 직접 입력
  - 사전 정의 도시: 서울 강남, 서울 종로, 부산 해운대, 대전, 제주, 영월, 양양, 무주 (좌표·기본 Bortle은 SPEC § FR-1 참조)
- **날짜**: 기본값 = 오늘
- **시간**: 기본값 = 현재 시각 (UTC 변환하여 백엔드 전달)
- **광공해**: Bortle 1~9 슬라이더, 기본값 7
- **(Q4·Q5)** 한국어 UI만, 추가 위치 입력 옵션 없음 (SPEC 그대로)

### FR-2: 천문 계산 (P0) — *외부 라이브러리 금지, SPEC § 4 공식 직접 구현*
- **FR-2.1** 줄리안 날짜 (JD) — SPEC § 4.1
- **FR-2.2** 항성시 (LST) — SPEC § 4.2
- **FR-2.3** 적도 → 지평 좌표 변환 (Alt/Az) — SPEC § 4.3
- **FR-2.4** 태양 좌표 근사 — SPEC § 4.4
- **FR-2.5** 일몰/일출 + 시민/항해/천문 박명 — SPEC § 4.5 (zenith=90.8333° / 96° / 102° / 108°)
- **FR-2.6** 달 위상 + illumination + 위상 이름·이모지 — SPEC § 4.6

### FR-3: 가시성 필터링 (P2)
- 지평선 위(Alt > 0°)인 별만 표시
- Bortle 등급 → 한계 등급 매핑(SPEC § 5) 적용
- 별자리 내 주요 별이 **2개 이상** 보일 때만 별자리 표시

### FR-4: 별자리 추천 점수 (P1)
- `score = 0.4 * visibility_pct + 0.35 * altitude_score + 0.25 * star_count_score`
  - `visibility_pct` ∈ [0,1]
  - `altitude_score` ∈ [0,1] (30°~80° 사이 최고)
  - `star_count_score` = 보이는 별 수 / 총 별 수
- Top 3 추출 → API 응답에 포함

### FR-5: 시각화 (P0)
- 원형 지평선 돔 SVG 맵
- 별 등급에 따른 점 크기: mag ≤ 1 (5px), mag ≤ 3 (3px), mag ≤ 6.5 (1.5px)
- 별자리 선 그리기 (`constellations.json` `line_pairs`)
- 한국어 별자리 라벨, 방위(N/S/E/W), 고도 보조선(30°/60°)
- 좌표 변환: SPEC § FR-5 공식 그대로

### FR-6: 별자리 상세 정보 (P3)
- 별자리 클릭 → 이름(한/라/약어), 소속 별 목록(등급순), 평균 방위/고도, 신화 텍스트 표시

### FR-7: 시간 슬라이더 (P4)
- 일몰~다음날 일출 사이를 슬라이더로 스크럽
- 슬라이더 이동 시 별/별자리 위치가 업데이트되어 별의 일주 운동을 시각화

### FR-8: 통신 트리거 (Q7=A)
- 입력값(위치/날짜/시간/Bortle/슬라이더) 변경 시 **300 ms 디바운스 후 자동 호출**

### FR-9: 에러 처리 (Q8=A)
- 백엔드 4xx/5xx, 네트워크 오류 → 상단 토스트/배너로 한국어 메시지 표시
- 마지막 정상 응답으로 그려진 화면은 그대로 유지 (빈 화면 금지)

### FR-10: API 명세
- `POST /api/observe` — 관측 결과 (별/별자리/태양/달/한계 등급) — SPEC § 7
- `GET /api/locations` — 사전 정의 도시 목록
- `GET /api/constellations/{code}` — 별자리 상세(신화 포함)
- 요청·응답 스키마는 **SPEC § 7을 그대로 따름**

---

## 4. Non-Functional Requirements

### NFR-1: 성능
- API 응답 시간 ≤ **500 ms**
- 맵 갱신(프론트 렌더) ≤ **1 초**
- 초기 로딩 ≤ **3 초**

### NFR-2: 정확성
- 좌표 변환 오차 ≤ **1°**
- 박명 계산 오차 ≤ **5분**

### NFR-3: 데이터 로딩 (Q6=A)
- `stars.csv`, `constellations.json`은 **백엔드 시작 시 1회 메모리 로드** → Pandas DataFrame / dict 보관
- 외부 네트워크 호출, DB, 캐시 서버 없음

### NFR-4: 호환성
- 모바일 대응: **375 px 이상**
- 다크 테마(배경 #0f172a)
- 한국어 UI

### NFR-5: 접근성
- WCAG 2.1 AA (다크 배경 대비)
- 키보드 네비게이션 가능한 컨트롤

### NFR-6: 운영
- localhost 데브 서버만 (배포 없음)
- 인증·세션 없음 (단일 사용자)
- 시간대 기본값: Asia/Seoul (+9)

### NFR-7: 의존성 정책 (SPEC § 2)
- ❌ AWS, 외부 API, DB, 인증
- ✅ Python 3.11+, FastAPI, Pydantic, Pandas, NumPy
- ✅ React 18, Vite, TypeScript, Tailwind CSS
- ✅ 천문 계산은 표준 라이브러리(math, datetime)로 직접 구현

### NFR-8: 테스트 커버리지 (Q9=B)
- **단위 테스트**: 천문 계산 함수(JD, LST, Alt/Az, 태양/달, 박명) — pytest
- **통합 테스트**: FastAPI TestClient로 3개 엔드포인트 검증
- **검증 시나리오**: SPEC § 12의 6개 시나리오를 자동화된 테스트로 작성
  1. 서울 2026-06-06 21:30 KST, Bortle 7 → 큰곰자리 북쪽 60°±5° 부근
  2. Bortle 1→9 변경 시 별 개수 ~9000 → ~200
  3. 일몰 ≈ 19:48 KST (6월 서울)
  4. 천문 박명 종료 ≈ 21:28 KST
  5. 보름달(phase≈0.5) → illumination ≈ 100%
  6. 오리온자리는 6월 서울에서 보이지 않음 (태양 근처)
- 프론트엔드 컴포넌트 테스트는 **이번 범위에서 제외** (수동 시연으로 검증)

---

## 5. Scope (Q3=C)

이번 범위는 **P0 ~ P4 전부**:

| 우선순위 | 기능 | 포함 |
|---|---|---|
| **P0** | 좌표 변환 + 별자리 맵 시각화 | ✅ |
| **P1** | Top 3 추천 + 일몰/박명 | ✅ |
| **P2** | 광공해 필터링 + 달 위상 | ✅ |
| **P3** | 별자리 상세 정보 (클릭) | ✅ |
| **P4** | 시간 슬라이더 (별 일주 운동) | ✅ |

---

## 6. Out of Scope (명시적 제외)

- 외부 네트워크 API 호출 (모든 계산은 로컬)
- 데이터베이스, 인증, 세션
- 클라우드 배포 (Apollo, AWS, Docker 컨테이너 등)
- 다국어 (한국어 전용)
- 위치 자동 감지 (Geolocation API), 도시 검색 자동완성
- AstroPy 등 외부 천문 라이브러리 사용 (직접 구현 강제)
- AI-DLC Security Extension 룰 (워크샵 데모이므로 OFF)
- AI-DLC Property-Based Testing Extension (OFF — 일반 단위 테스트만)
- 프론트엔드 컴포넌트 자동화 테스트 (Vitest 등)

---

## 7. 디렉토리 구조 (예정)

SPEC § 2 그대로:

```
stargazer/
├── backend/
│   ├── pyproject.toml
│   ├── main.py
│   ├── routers/
│   ├── models/
│   ├── services/         # 천문 계산 모듈
│   └── data/             # 심볼릭 링크 또는 복사
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── src/
│       ├── App.tsx
│       ├── components/
│       ├── api/
│       └── types/
├── data/                 # 원본
│   ├── stars.csv
│   └── constellations.json
└── SPEC.md
```

보일러플레이트는 처음부터 새로 작성 (Q10=A).

---

## 8. Extension Configuration

| Extension | Enabled | 결정 근거 |
|---|---|---|
| Security Baseline | **No** | Q1=B — PoC/워크샵 데모 |
| Property-Based Testing | **No** | Q2=C — 일반 단위 테스트로 충분 |

---

## 9. Verification Question 응답 매핑

| Q | 답 | 반영 위치 |
|---|---|---|
| Q1 | B | § 8 (Security OFF), § 6 (Out of Scope) |
| Q2 | C | § 8 (PBT OFF), § 6 (Out of Scope) |
| Q3 | C | § 5 (P0~P4 전부) |
| Q4 | A | NFR-4, FR-1 |
| Q5 | A | FR-1 |
| Q6 | A | NFR-3 |
| Q7 | A | FR-8 |
| Q8 | A | FR-9 |
| Q9 | B | NFR-8 |
| Q10 | A | § 7 |

---

## 10. 핵심 요약 (Summary)

- **무엇을**: 위치·시간·광공해 입력 → 그 시점 실제 보이는 별/별자리를 SVG 돔 맵으로 시각화 + Top 3 추천
- **어떻게**: FastAPI(천문 계산 직접 구현) + React+Vite+TS+Tailwind, 모든 데이터는 로컬 CSV/JSON 메모리 로드
- **어디까지**: P0~P4 전 기능 (시간 슬라이더 포함)
- **품질**: 좌표 ±1°, API ≤ 500 ms, SPEC § 12 검증 시나리오 자동 테스트
- **비포함**: 배포, 인증, 외부 API, 다국어, AI-DLC Security/PBT 확장
