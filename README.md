# StarGazer

> 데이터야놀자 2026 · AI-DLC Workshop · 별자리 관측 플래너

> **"오늘 밤 우리 동네에서 어떤 별자리가 보일까?"**
> 위치/시간/광공해 조건을 입력하면 그 시점에 실제로 보이는 별과 별자리를 시각화하고 추천하는 웹 애플리케이션.

---

## 🎯 워크샵 목표

- AI-DLC(AI-Driven Development Lifecycle)의 **Inception → Construction** 사이클을 직접 경험
- Kiro와 함께 **요구사항 정의 → User Story → Application Design → 코드 생성**까지 전체 흐름 체험
- "데이터/AI 직군이지만 개발자가 아니어서 망설였던 사람"이 **풀스택 웹앱**을 직접 완성하는 자신감 획득
- Vibe Coding 대비 AI-DLC가 만드는 **결과물의 일관성/정확성/확장성** 차이 체감

---

## 📁 폴더 구조

```
stargazer/
├── README.md                  ← 본 문서 (전체 개요)
├── PROJECT_OVERVIEW.md        ← 프로젝트 배경 / 컨셉 / 비전
├── TECH_STACK.md              ← 기술 스택 상세 / 선택 이유
├── REQUIREMENTS.md            ← 페르소나 / User Story / 기능/비기능 요구사항
├── CONSTRAINTS.md             ← 시간/환경/스코프 제약사항
└── mockup.html                ← UX/UI 시안 (single-file HTML, 더미 데이터)
```

---

## 🚀 빠른 시작

### Mockup 열어보기

```bash
open ~/Desktop/DNOL/stargazer/mockup.html
```

브라우저에서 바로 열림. 외부 의존성은 Tailwind CDN뿐이며, 인터넷만 있으면 동작.

### 워크샵 컨텍스트 빠르게 파악

| 알고 싶은 것 | 읽을 문서 |
|---|---|
| 왜 이 프로젝트를 만드나? | [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) |
| 무엇으로 만드나? (FastAPI, React 등) | [TECH_STACK.md](./TECH_STACK.md) |
| 어떻게 동작해야 하나? | [REQUIREMENTS.md](./REQUIREMENTS.md) |
| 시간/환경 제약은? | [CONSTRAINTS.md](./CONSTRAINTS.md) |
| 화면이 어떻게 생겼나? | `mockup.html` 열어보기 |

---

## ⏱️ 워크샵 타임라인 (총 약 3시간)

| 구간 | 시간 | 내용 |
|------|------|------|
| Intro & AI-DLC 세션 | 30~40분 | AI-DLC 개념 + Kiro 데모 |
| 환경 세팅 | 20분 | Kiro 설치/로그인 + 보일러플레이트 clone + 의존성 설치 |
| **Inception** | **50분** | 요구사항 명확화 → User Story → Design → Unit 분할 |
| **Construction** | **40분** | Functional/NFR 설계 → 코드 생성 → 빌드/테스트 |
| Demo & Survey & Closing | 25~30분 | 팀별 시연 + 회고 + 마무리 |

---

## 🛠️ 기술 스택 (요약)

```
Backend:   FastAPI (Python 3.11+) + Pydantic
Frontend:  React + Vite + TypeScript
Style:     Tailwind CSS
Chart:     SVG / Plotly.js
Data:      HYG Database (CSV, mag ≤ 6.5, ~9,000개)
AI Tool:   Kiro CLI / IDE
Auth:      AWS Builder ID 또는 Google (Kiro 로그인)
```

> 상세 내용 + 선택 이유는 [TECH_STACK.md](./TECH_STACK.md) 참조.

---

## 🎨 화면 미리보기

`mockup.html`에서 확인 가능. 주요 영역:

```
┌─────────────────────────────────────────────────┐
│ 🌟 StarGazer        📍 서울 강남구  🕐 21:30  │  ← Header
├─────────────────────────────────────────────────┤
│ [위치] [날짜] [시간] [광공해 슬라이더]           │  ← Controls
├──────────────────────────┬──────────────────────┤
│                          │ 🌙 오늘 밤 관측 정보   │
│      🌌 밤하늘 맵         │  - 일몰 / 박명         │
│   (SVG 지평선 +          │  - 최적 관측 시간      │
│    별자리 선)            │  - 달 위상             │
│                          ├──────────────────────┤
│   • 큰곰자리              │ ⭐ 베스트 별자리 Top 3 │
│   • 사자자리              │   - 큰곰자리 9.2       │
│   • 목동자리              │   - 사자자리 8.7       │
│                          │   - 목동자리 8.1       │
├──────────────────────────┴──────────────────────┤
│ 별자리 상세 정보 (선택 시)                        │
│  - 소속 별 / 등급 / 위치 / 신화                   │
└─────────────────────────────────────────────────┘
```

---

## 📋 핵심 메시지 (참가자용)

> **"3시간 안에, 코드 한 줄 안 쓰고도, 좌표 변환과 광공해 룰까지 정확한 풀스택 앱을 만들 수 있습니다."**
>
> 단, 그러려면 **Spec을 잘 써야** 합니다. AI-DLC가 그걸 도와줍니다.

---

## 📝 Notes

- 본 프로젝트는 워크샵 진행을 위한 **사전 기획 문서** 모음입니다.
- 실제 워크샵에서는 참가자가 이 Requirements를 받아 Kiro와 함께 Inception/Construction을 진행합니다.
- 보일러플레이트(빈 백엔드/프론트엔드 골격)는 별도로 제공 예정.
