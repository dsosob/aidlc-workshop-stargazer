# NFR Requirements — Unit 3 `frontend-ui`

> Unit 3는 React+Vite+TS+Tailwind+Zustand UI. 핵심 NFR은 응답성·모바일·접근성·다크 테마.

---

## 1. Performance Requirements (NFR-1)

| 항목 | 목표 | 측정 |
|---|---|---|
| **맵 갱신** (입력 변경 → SkyMap 리렌더 완료) | **≤ 1초** | 디바운스 300ms + Backend 25ms + 네트워크 5ms + React 렌더 ~100ms = ~430ms |
| **초기 로딩** (페이지 진입 → 맵 첫 렌더) | **≤ 3초** | Vite cold start + bundle DL + listLocations + 첫 observe |
| **별자리 클릭 → 상세 카드 표시** | < 500ms | apiClient.getConstellation 약 5ms + 렌더 |
| **별 점 hover/focus 반응** | < 16ms (60fps) | 순수 CSS hover, JS 개입 없음 |
| **번들 크기** | < 300KB gzipped | React 18 + Zustand + 직접 작성 코드 |

### 1.1 렌더 비용 추정

| 시나리오 | DOM 노드 수 |
|---|---|
| 별 점 (Bortle 7, 서울) | ~242 `<circle>` |
| 별자리 선 (가시 별자리 ~29개 × ~10 lines) | ~290 `<line>` |
| 별자리 라벨 | ~29 `<text>` |
| **합계** | ~560 SVG 요소 |

→ React 18에서 충분히 빠름. 가상화 불필요.

### 1.2 메모리

- 단일 `lastResponse` 객체 (~50~200KB JSON 직렬화 크기)
- Zustand store는 가벼움
- 메모리 누수 방지: useEffect cleanup으로 timeout cancel

---

## 2. Reliability Requirements

### 2.1 에러 복원 (US-9.1)

| 시나리오 | 동작 |
|---|---|
| 백엔드 미가동 | Toast + lastResponse 화면 유지 |
| 네트워크 실패 | 동일 |
| 422 (validation) | "입력 값을 다시 확인해 주세요." |
| 404 (별자리 미발견) | "별자리 정보를 찾을 수 없습니다." |
| 5xx | "관측 정보를 불러오지 못했습니다." |

### 2.2 디바운스 race condition

useEffect cleanup으로 직전 timeout 취소 → in-flight 응답이 stale 가능성 처리.

### 2.3 ConstellationDetail in-flight 처리

`selectedCode` 변경 시 직전 fetch는 cleanup으로 무시 (응답 도착해도 setState 안 함).

```typescript
useEffect(() => {
  let cancelled = false;
  apiClient.getConstellation(code).then(d => {
    if (!cancelled) setDetail(d);
  });
  return () => { cancelled = true; };
}, [selectedCode]);
```

---

## 3. Usability / Accessibility Requirements (NFR-4, NFR-5)

### 3.1 모바일 (NFR-4)

| 항목 | 목표 |
|---|---|
| 최소 가로 | **375px** |
| 한 손 조작 | 모든 컨트롤이 화면 내, 터치 타겟 ≥ 44×44px |
| 세로 레이아웃 | < 768px에서 1열 (SkyMap → InfoPanel → Top3Panel) |

### 3.2 접근성 (NFR-5: WCAG 2.1 AA)

| 항목 | 충족 방법 |
|---|---|
| **대비비** | 다크 배경 #0f172a 위 흰색 텍스트 16.7:1 (AAA 수준) |
| **키보드** | 모든 인터랙티브 요소가 native HTML 또는 `tabIndex={0}` + `onKeyDown` |
| **스크린 리더** | SVG에 `<title>` + `<desc>`, 별 hover/focus에 `<title>` (proper) |
| **포커스 표시** | 기본 outline 유지 + Tailwind `focus-visible:ring-2 ring-amber-400` |
| **언어 명시** | `<html lang="ko">` |
| **대체 텍스트** | 이모지 옆 한국어 텍스트 동반 (예: `🌖 기우는 달`) |

### 3.3 한국어 UI

- 모든 사용자 가시 텍스트는 한국어 (NFR-4)
- 수치는 한국식 표기: 24시간 HH:MM, MM/DD

---

## 4. Maintainability Requirements

| 항목 | 목표 |
|---|---|
| TypeScript | `strict: true` |
| 컴포넌트 크기 | 각 < 200 LoC |
| Props 타입 | 모두 명시 (no `any`) |
| 단방향 데이터 흐름 | store만 mutation, 컴포넌트는 read |
| 외부 의존성 | 7개 (react, react-dom, vite, ts, tailwindcss, postcss, autoprefixer, zustand) |
| 빌드 시간 | dev 시작 < 5초, prod 빌드 < 30초 |

---

## 5. Security Requirements

| 항목 | 처리 |
|---|---|
| XSS | React 자동 escape, `dangerouslySetInnerHTML` 사용 안 함 |
| 사용자 입력 | 위경도는 number, 다른 입력은 read-only로 BE 응답 사용 |
| 외부 자원 로드 | 0 — 모든 코드/CSS가 번들에 포함 |
| CORS | BE에서 처리 (Unit 2) |
| 환경 변수 노출 | `VITE_API_BASE`만 (이는 의도된 공개 정보) |

---

## 6. 외부 의존성 정책 (NFR-7 직접 매핑)

| 의존성 | 사용 |
|---|---|
| react / react-dom | ✅ UI |
| typescript | ✅ 컴파일 |
| vite + @vitejs/plugin-react | ✅ build/dev server |
| tailwindcss / postcss / autoprefixer | ✅ 스타일 |
| **zustand** | ✅ 상태 관리 (Q-A=B 결정) |
| 기타 | ❌ 없음 (D3, Plotly, axios, TanStack Query 등 모두 제외) |

---

## 7. Test Strategy (Q-9=B 결정 — FE 자동화 테스트 제외)

| 종류 | 처리 |
|---|---|
| 단위 테스트 (Vitest) | **본 범위 외** (Q-9=B) |
| 컴포넌트 테스트 (React Testing Library) | 본 범위 외 |
| **TypeScript 컴파일** | 빌드 게이트로 사용 (`tsc --noEmit`) |
| **수동 시연** | SPEC § 12 시나리오를 브라우저에서 시연 (Build & Test에서 진행) |
| 빌드 검증 | `npm run build` 무경고 + 무에러 |

---

## 8. 검증 게이트 (Code Generation 직후)

- [ ] `npm install` 성공
- [ ] `npm run dev` 시작 < 5초, http://localhost:5173 응답
- [ ] `tsc --noEmit` (또는 `npm run build`) 무에러
- [ ] BE(http://localhost:8000) 가동 시 첫 진입 → 맵 첫 렌더 ≤ 3초
- [ ] 도시 변경 → 디바운스 300ms 후 맵 갱신
- [ ] BE 미가동 시 토스트 표시 + 빈 화면 아님
- [ ] 모바일 375px viewport에서 모든 요소 가시
- [ ] 다크 테마 일관성
- [ ] OpenAPI Swagger UI에서 검증한 응답 → SkyMap 렌더 일치
