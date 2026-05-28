# NFR Design Patterns — Unit 3 `frontend-ui`

> NFR Requirements를 React/TypeScript 패턴으로 변환.

---

## 1. Performance Patterns

### 1.1 Zustand Selector 패턴 (불필요 리렌더 방지)

```typescript
// 좋음: 필요한 슬라이스만 구독
const latitude = useStore(s => s.input.latitude);
const sun = useStore(s => s.lastResponse?.sun);

// 나쁨: 전체 store 구독 → 어느 필드 바뀌어도 리렌더
const all = useStore();
```

각 컴포넌트는 **자기가 필요한 필드만** selector로 구독.

### 1.2 컴포넌트 메모이제이션 — 단순성 우선

`React.memo`, `useMemo`, `useCallback`은 **남용 안 함**:
- SkyMap이 큰 컴포넌트지만 lastResponse 변경 시 어차피 다시 그려야 함
- Top3Panel 등 작은 컴포넌트는 메모이제이션 오버헤드가 더 큼

> 예외: `altAzToXY` 같은 헬퍼 함수는 모듈 최상위 함수로 정의 (`useCallback` 불필요).

### 1.3 SVG 렌더 효율

- `<line>`, `<circle>`, `<text>` 모두 native SVG (가벼움)
- 별자리 라벨은 visible stars의 평균 위치만 계산 — `useMemo` 사용:
  ```typescript
  const labelPositions = useMemo(
    () => data?.constellations.map(c => computeLabelPosition(c)) ?? [],
    [data]
  );
  ```

### 1.4 키 (key) 안정성

- 별 점: `key={star.hip}`
- 별자리 선: `key={`${con.code}-${idx}`}`
- React reconciliation 효율 보장.

### 1.5 디바운스 패턴 (이미 정의됨)

`useObserve` 훅 내부 `useEffect` + `setTimeout` + cleanup. 라이브러리 의존성 없음.

### 1.6 초기 로딩 최적화

- `index.html`은 정적 (별도 fetch 없음)
- Vite는 dev에서 ESM 직접 서빙 → 빠른 시작
- 첫 `apiClient.observe`가 cold call이라도 BE 1~2초 시작 + 네트워크 0ms = ~1.5초 이내 응답
- React 18의 `<Suspense>` 미사용 (단순화)

---

## 2. Resilience Patterns

### 2.1 useObserve Race Condition 방지

```typescript
useEffect(() => {
  let cancelled = false;
  const t = setTimeout(async () => {
    if (cancelled) return;
    try {
      const res = await apiClient.observe(req);
      if (cancelled) return;       // unmount or new effect
      store.setResponse(res);
    } catch (err) {
      if (cancelled) return;
      store.setError(...);
    }
  }, 300);

  return () => {
    cancelled = true;
    clearTimeout(t);
  };
}, [input]);
```

### 2.2 ConstellationDetail Stale Closure

같은 패턴: `cancelled` flag.

### 2.3 lastResponse 보존 (FR-9)

`store.setError(msg)`는 lastResponse를 변경하지 않음 — 마지막 정상 화면 유지.

### 2.4 ApiError 분기 처리

```typescript
function mapErrorToMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 422) return ERROR_MESSAGES.VALIDATION;
    if (err.status === 404) return ERROR_MESSAGES.NOT_FOUND_CONSTELLATION;
  }
  return ERROR_MESSAGES.NETWORK;
}
```

### 2.5 Validation 실패 시 호출 보류

```typescript
if (latitude < -90 || latitude > 90) {
  store.setError("위도는 -90 ~ +90 사이의 값이어야 합니다.");
  return;   // API 호출하지 않음
}
```

---

## 3. Accessibility Patterns (NFR-5)

### 3.1 Focus Management

```typescript
<button data-testid="constellation-detail-close-btn"
        className="focus-visible:ring-2 focus-visible:ring-amber-400">
  ✕
</button>
```

### 3.2 SVG Semantic

```html
<svg role="img" aria-labelledby="sky-map-title">
  <title id="sky-map-title">오늘 밤 별자리 맵</title>
  <desc>관측 위치/시간/광공해에 따른 별자리 시각화</desc>
  ...
</svg>
```

### 3.3 별자리 클릭 가능 영역 키보드 지원

```typescript
<text role="button" tabIndex={0}
      onClick={() => onSelect(c.code)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(c.code); }}}>
  {c.name_ko}
</text>
```

### 3.4 토스트 ARIA

```html
<div role="status" aria-live="polite">
  {errorMessage}
</div>
```

### 3.5 한국어 명시

```html
<html lang="ko">
```

---

## 4. State Management Patterns (Zustand)

### 4.1 Slice 패턴

작은 앱이므로 모든 상태를 단일 store에 둠. 큰 앱이면 slice로 분리하지만 본 unit은 그럴 필요 없음.

### 4.2 Action 직접 호출

```typescript
// 컴포넌트 안에서
const setInput = useStore(s => s.setInput);
setInput({ bortle: 5 });
```

`dispatch` 패턴 사용 안 함 (Zustand 관용구).

### 4.3 Store 외부 호출 (App 시작 시)

```typescript
// App.tsx
useEffect(() => {
  apiClient.listLocations().then(useStore.getState().setLocations);
}, []);
```

### 4.4 Persistence

미사용. 새로고침 시 상태 초기화 (워크샵 단순성).

---

## 5. Styling Patterns (Tailwind)

### 5.1 Atomic Class 직접 사용

```html
<div className="bg-slate-900 text-slate-200 min-h-screen p-4">
  <div className="flex flex-col md:flex-row gap-4">
    ...
  </div>
</div>
```

### 5.2 컴포넌트 변형은 `className` props로

```typescript
<button className={`px-3 py-1 rounded ${isActive ? 'bg-amber-400 text-slate-900' : 'bg-slate-700 text-slate-200'}`}>
```

### 5.3 CSS 변수 미사용

Tailwind utility로 충분. 별자리 강조는 `stroke="#fbbf24"` 직접 SVG 속성 사용.

---

## 6. Form Patterns

### 6.1 Controlled Components

모든 input은 store value를 source of truth로 사용:

```typescript
<input type="number" value={latitude}
       onChange={e => store.setInput({ latitude: +e.target.value })} />
```

### 6.2 디바운스 vs onBlur

- 모든 입력: `onChange` 즉시 store 갱신 → useObserve가 디바운스
- onBlur 별도 처리 안 함 (단순화)

---

## 7. 의도적으로 적용 안 하는 패턴

| 패턴 | 제외 이유 |
|---|---|
| Code splitting / lazy load | SPA 단일 페이지, 의미 없음 |
| Service Worker / PWA | 워크샵 범위 외 |
| SSR / SSG | localhost only, 클라이언트 렌더링만 |
| Suspense / Error Boundary | 단순한 try/catch + lastResponse fallback로 충분 |
| Concurrent rendering 명시적 사용 | React 18 자동 처리 |
| useCallback / React.memo 남용 | 측정 후 필요 시 도입 (현재 불필요) |
| Virtualization (react-window 등) | DOM 노드 ~560개로 충분 |
| Form 라이브러리 (react-hook-form) | 단순 입력으로 native form만 사용 |
| Animation 라이브러리 (framer-motion) | CSS transition으로 충분 |

---

## 8. NFR ↔ 패턴 매핑

| NFR | 적용 패턴 |
|---|---|
| 맵 갱신 ≤1초 | § 1.1 selector, § 1.3 useMemo, § 1.4 키 |
| 초기 로딩 ≤3초 | § 1.6 (lean bundle, no Suspense) |
| 60fps hover | § 1.2 (no JS overhead, CSS only) |
| 에러 복원 (US-9.1) | § 2.1 cancelled flag, § 2.3 lastResponse 보존, § 2.4 분기 |
| race condition | § 2.1, § 2.2 |
| 접근성 AA | § 3.1~§ 3.5 |
| 모바일 | § 5.1 Tailwind responsive |
| 단일 store | § 4.1, § 4.2 |
| 단순성 | § 7 (의도적 제외 9가지) |
