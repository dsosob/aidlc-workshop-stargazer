# Code Generation Plan — Unit 3 `frontend-ui`

> **Single Source of Truth**: 17개 파일을 생성하여 React+Vite+TS+Tailwind+Zustand SPA 완성.
> **Workspace Root**: `/Users/ksuyeon/Desktop/DNOL/stargazer`
> **Code Location**: `frontend/`
> **Documentation**: `aidlc-docs/construction/frontend-ui/code/`

---

## Unit Context

### 매핑 스토리
- **US-1.1, 1.2, 1.3, 1.4** ★ 입력 컨트롤 — `Controls.tsx`
- US-3.1, 3.2 (시각) — `SkyMap.tsx` (BE 응답 그대로 표시)
- US-4.1 ★ Top 3 UI — `Top3Panel.tsx`
- **US-5.1** ★ 돔 맵 — `SkyMap.tsx`
- **US-6.1** ★ 별자리 상세 — `ConstellationDetail.tsx` + SkyMap 클릭
- **US-7.1** ★ 시간 슬라이더 — `TimeSlider.tsx`
- **US-8.1** ★ 자동 갱신 — `useObserve.ts`
- **US-9.1** ★ 에러 토스트 — `Toast.tsx` + store
- US-10.1 ★ FE — `api/client.ts` + `types/api.ts`
- US-INFO.1 (UI) — `InfoPanel.tsx`

### 의존성
- BE Unit 2의 HTTP API (`http://localhost:8000`)
- 외부: react, react-dom, zustand (+ dev: vite, ts, tailwind, postcss, autoprefixer)

---

## 실행 단계 (Sequential)

### Step 1: 프로젝트 구조 셋업
- [x] `frontend/package.json` — 의존성, scripts (dev/build/typecheck)
- [x] `frontend/tsconfig.json` (strict)
- [x] `frontend/tsconfig.node.json` (vite config용)
- [x] `frontend/vite.config.ts` — React plugin, port 5173
- [x] `frontend/tailwind.config.js` — content paths
- [x] `frontend/postcss.config.js` — tailwindcss + autoprefixer
- [x] `frontend/.gitignore`
- [x] `frontend/index.html` — `<html lang="ko">`, root div

### Step 2: 진입점 & 스타일
- [x] `frontend/src/main.tsx` — React mount
- [x] `frontend/src/styles/index.css` — Tailwind directives + 다크 base
- [x] `frontend/src/vite-env.d.ts` — Vite 타입 참조 (typecheck 위해 추가)

### Step 3: 타입 + API 클라이언트 + Store
- [x] `frontend/src/types/api.ts` — SPEC § 7 미러 (10 interfaces)
- [x] `frontend/src/api/client.ts` — fetch wrapper + ApiError + 3 메서드
- [x] `frontend/src/store.ts` — Zustand store (input + actions)

### Step 4: Hooks & Utils
- [x] `frontend/src/utils/time.ts` — KST↔UTC 변환, formatHHMM
- [x] `frontend/src/hooks/useObserve.ts` — 디바운스 300ms + cancelled flag

### Step 5: UI 컴포넌트 (8개)
- [x] `frontend/src/components/Header.tsx`
- [x] `frontend/src/components/Controls.tsx` (US-1.1~1.4)
- [x] `frontend/src/components/SkyMap.tsx` (US-5.1, 6.1) — SVG, altAzToXY, magToRadius
- [x] `frontend/src/components/InfoPanel.tsx` (US-INFO.1)
- [x] `frontend/src/components/Top3Panel.tsx` (US-4.1)
- [x] `frontend/src/components/ConstellationDetail.tsx` (US-6.1)
- [x] `frontend/src/components/TimeSlider.tsx` (US-7.1)
- [x] `frontend/src/components/Toast.tsx` (US-9.1)

### Step 6: App
- [x] `frontend/src/App.tsx` — 레이아웃 + useObserve mount + listLocations effect

### Step 7: 검증
- [x] `npm install` 성공 (135 packages, 8s)
- [x] `npm run typecheck` (tsc --noEmit) 무에러
- [x] `npm run build` 무에러 (161KB JS, 52KB gzipped, 11KB CSS, 434ms)
- [x] BE(`uvicorn`) + `npm run dev` 풀스택 통합 검증 완료
- [x] `/api/locations` 8 도시 응답 확인
- [x] `/api/observe` 서울 6/6 21:30 KST → top3 ['Crv', 'Leo', 'UMa'], moon 🌖 기우는 달 63% 확인

### Step 8: 코드 요약
- [x] `aidlc-docs/construction/frontend-ui/code/code-summary.md`

### Step 9: 진행 갱신
- [x] 본 plan 모든 step [x]
- [x] aidlc-state.md Unit 3 Code Generation [x]
- [x] audit.md timestamp

---

## 검증 결과
- **빌드**: typecheck OK, production build 161 kB JS (52 kB gzipped, 목표 <300KB의 17%), 434ms
- **Dev 서버**: 109ms 시작, HTTP 200
- **풀스택 통합**: BE+FE 동시 가동, /api/observe 정상 응답
- **SPEC § 12**: 6/6 시나리오 풀스택으로 응답 검증 (UI 수동 시연은 Build & Test 단계)

---

## 생성 파일 예상

| 영역 | 파일 수 | 예상 LoC |
|---|---|---|
| 빌드 설정 | 8 | ~150 |
| 진입점 + 스타일 | 2 | ~30 |
| 타입/api/store | 3 | ~250 |
| hooks/utils | 2 | ~100 |
| 컴포넌트 | 8 | ~700 |
| App | 1 | ~80 |
| code-summary.md | 1 | ~120 |
| **Total** | **25** | **~1,430 LoC** |

---

## 검증 게이트

- [ ] `npm install` 성공
- [ ] `npm run typecheck` 무에러
- [ ] `npm run build` 무경고
- [ ] dev 서버 + BE 가동 시 첫 진입 < 3초
- [ ] 5 사용자 흐름 시나리오 수동 시연 완료 (Functional Design § 3 참조)
- [ ] 모바일 375px viewport에서 모든 요소 가시
- [ ] 다크 테마 일관성
- [ ] 한국어 UI

---

## SPEC § 12 시나리오 (Unit 3 시연)

자동화 테스트 없음(Q-9=B), 모두 수동 시연:

| § 12 | 시연 방법 |
|---|---|
| 1 | 서울 강남 + 2026-06-06 + 21:30 + Bortle 7 → SkyMap에 큰곰자리 라벨 표시 + Top3Panel에 큰곰자리 표시 |
| 2 | Bortle 1 ↔ 9 슬라이더 → 별 점 개수 시각적 변화 |
| 3 | InfoPanel sunset 19:48 KST 표시 |
| 4 | InfoPanel astronomical_twilight_end 21:42 KST 표시 (Unit 1 한계 일관) |
| 5 | 보름달 시각 입력 시 InfoPanel "🌕 보름달 100%" 표시 |
| 6 | 6/6 21:30 KST에서 SkyMap에 오리온자리 라벨 표시 안 됨 |
