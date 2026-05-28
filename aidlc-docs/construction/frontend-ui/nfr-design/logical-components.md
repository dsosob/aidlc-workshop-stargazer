# Logical Components — Unit 3 `frontend-ui`

## 1. 컴포넌트 인벤토리 (Functional Design 정의됨)

### 1.1 Application 컴포넌트

| 컴포넌트 | 종류 | 위치 |
|---|---|---|
| App | Container | `src/App.tsx` |
| Header | UI | `src/components/Header.tsx` |
| Controls | Form (US-1.x) | `src/components/Controls.tsx` |
| SkyMap | SVG visualization (US-5.1) | `src/components/SkyMap.tsx` |
| InfoPanel | UI (US-INFO.1) | `src/components/InfoPanel.tsx` |
| Top3Panel | UI (US-4.1) | `src/components/Top3Panel.tsx` |
| ConstellationDetail | UI + side fetch (US-6.1) | `src/components/ConstellationDetail.tsx` |
| TimeSlider | Form (US-7.1) | `src/components/TimeSlider.tsx` |
| Toast | UI (US-9.1) | `src/components/Toast.tsx` |
| Zustand store | State (cross-cutting) | `src/store.ts` |
| useObserve | Hook (US-8.1, US-9.1) | `src/hooks/useObserve.ts` |
| apiClient | HTTP client | `src/api/client.ts` |
| types/api.ts | TS types | `src/types/api.ts` |

### 1.2 NFR Design에서 추가되는 인프라 / 미들웨어

| 컴포넌트 | 종류 | 위치 |
|---|---|---|
| **`<html lang="ko">`** | Markup | `index.html` |
| **Tailwind config** | Build config | `tailwind.config.js`, `postcss.config.js` |
| **TypeScript config** | Build config | `tsconfig.json` (strict 활성) |
| **Vite config** | Build config | `vite.config.ts` |
| **`mapErrorToMessage` helper** | Util | `src/api/client.ts` 안 |
| **Tailwind utility CSS** | Bundled CSS | (Tailwind JIT 자동 생성) |
| **`buildIsoUTC`, `parseSunsetMin` helpers** | Util | `src/utils/time.ts` |

## 2. 추가하지 않는 컴포넌트

| 후보 | 제외 이유 |
|---|---|
| `<ErrorBoundary>` | try/catch + lastResponse 유지로 충분 |
| `<Suspense>` | data fetching이 단순하고 isLoading state로 처리 가능 |
| `<Layout>` 분리 컴포넌트 | App.tsx에 인라인으로 충분 |
| Service Worker | PWA 범위 외 |
| Web Worker | CPU-bound 작업 없음 (BE에서 처리) |
| Lazy-loaded route components | 단일 페이지, 라우팅 없음 |
| Theme provider | 다크 테마 고정 |
| i18n (i18next 등) | 한국어만 (NFR-4) |
| Form library | native input만 사용 |
| Animation library | Tailwind transition으로 충분 |
| Test runner | Q-9=B로 미설치 |

## 3. 데이터 저장소

| 종류 | 사용 |
|---|---|
| Zustand 메모리 store | ✅ 단일 |
| localStorage | ❌ (워크샵 단순성) |
| sessionStorage | ❌ |
| IndexedDB | ❌ |
| HTTP cache (browser) | ✅ (자동) — `/api/locations`는 한 번만 호출하므로 캐시 의미 없음 |

## 4. 통신

| 인터페이스 | 종류 | 패턴 |
|---|---|---|
| BE → FE | HTTP/JSON | fetch + JSON.parse + ApiError throw |
| 컴포넌트 ↔ Store | Zustand selector | useStore(s => s.X) |

## 5. 빌드 / 런타임

| 항목 | 결정 |
|---|---|
| 빌드 도구 | Vite |
| 출력 | dev: ESM 모듈 직접 / prod: rollup 번들 |
| 실행 | `npm run dev` (dev 서버) |
| 포트 | 5173 (Vite 기본) |
| 메모리 | dev ~200MB, browser tab ~100MB |
| Hot reload | Vite HMR 자동 |

## 6. 관찰성

| 항목 | 결정 |
|---|---|
| Console logging | 에러만 (`console.error`) |
| Sentry / 에러 트래킹 | ❌ |
| Analytics | ❌ |
| Performance API 측정 | (선택) `performance.mark` 사용 가능, 워크샵 시연 시 |

## 7. 결론

Unit 3는 **lean SPA**로 인프라 컴포넌트를 최소화. 외부 라이브러리 7개(react/react-dom/zustand + 5 dev 도구)만 사용. PWA, 워커, Suspense 등 워크샵 범위 외 패턴은 제외.

다음 단계 **Code Generation**에서:
- 13 컴포넌트 + 1 hook + 1 store + 1 client + 1 types
- 빌드 설정 4개 (vite/tailwind/postcss/tsconfig + index.html)
- 약 18개 파일 + package.json/index.html
