# Business Rules — Unit 3 `frontend-ui`

---

## 1. 입력 검증 / 디폴트 (FR-1, FR-2)

### 1.1 초기 디폴트

```typescript
const DEFAULT_INPUT: InputState = {
  locationKey: 'seoul-gangnam',
  latitude: 37.498,
  longitude: 127.028,
  date: todayKstYYYYMMDD(),       // 오늘 (KST)
  time: nowKstHHMM(),              // 현재 시각 (KST)
  bortle: 8,                       // 강남 default_bortle
};
```

### 1.2 위경도 직접 입력 검증

```
latitude  ∈ [-90, +90]    ← 입력창 type="number" min/max
longitude ∈ [-180, +180]
```

- 범위 초과 시 토스트 메시지 ("위도는 -90 ~ +90 사이의 값이어야 합니다.") 표시 + API 호출 하지 않음 (FR-9)
- 빈 값일 때는 호출 보류 (직전 정상 값 유지)

### 1.3 Bortle 슬라이더

```
bortle ∈ [1, 9], 정수, step=1
```

UI 옆에 한국어 라벨 + 한계 등급 표시:
```
"Bortle 7 (교외/도시 경계) — 한계 등급 4.0"
```

`bortle_to_limiting_mag`는 SPEC § 5 표를 그대로 FE에 복제 (BE에서도 같은 매핑이지만 표시는 BE 응답 값을 그대로 사용해도 OK).

### 1.4 도시 드롭다운

`/api/locations` 응답 그대로 표시. 선택 시:
```
store.setInput({
  locationKey: loc.key,
  latitude: loc.lat,
  longitude: loc.lon,
  bortle: loc.default_bortle,
});
```

위경도 직접 입력 시 `locationKey: null` ("직접 입력").

---

## 2. 디바운스 정책 (FR-8)

| 항목 | 값 |
|---|---|
| 디바운스 시간 | **300 ms** (Q-A=B 결정) |
| 적용 범위 | 위치(드롭다운/위경도/날짜/시간/Bortle/TimeSlider) **모두** |
| 동일 입력 중복 호출 | 차단 (cleanup으로 직전 timeout cancel) |
| 호출 중에도 입력 변경 | 마지막 입력만 반영 (in-flight 응답은 수신 후 폐기 또는 덮어쓰기 — useObserve 자체가 useEffect cleanup으로 stale closure 처리) |
| 명시적 "관측 시작" 버튼 | 제공하지 않음 (Q-7=A) |

---

## 3. 다크 테마 / 색상 (NFR-4 + SPEC § 8)

| 영역 | 색상 |
|---|---|
| 배경 | `#0f172a` (slate-900) |
| 별 점 (기본) | `#ffffff` |
| 별 점 (밝은 등급) | `#fbbf24` (amber-400) — 선택 사항 |
| 별자리 선 | `rgba(255, 255, 255, 0.3)` |
| 별자리 선 (강조) | `#fbbf24` (선택된 별자리) |
| 별자리 라벨 | `rgba(255, 255, 255, 0.7)`, 12px |
| 텍스트 (본문) | `#e2e8f0` (slate-200) |
| 토스트 (에러) | `#dc2626` 배경 + 흰색 텍스트 |
| 박명 트랙 강조 | 검은색 (관측 가능 시간) vs 회색 (박명/낮) |

### 3.1 Tailwind 설정

`tailwind.config.js`에 다크 색 팔레트 추가하지 않고, `darkMode: 'class'`로 하지 않음. 기본 색상이 다크 테마이므로 `bg-slate-900` 등 직접 사용.

---

## 4. 모바일 (NFR-4)

### 4.1 브레이크포인트

| 영역 | 정책 |
|---|---|
| 모바일 | `< 768px` — 세로 1열 (SkyMap → InfoPanel → Top3Panel) |
| 태블릿/데스크탑 | `>= 768px` — SkyMap 좌측, 패널 우측 (mockup) |
| 최소 가로 | 375px (NFR-4) |

Tailwind 클래스: `flex-col md:flex-row`, `w-full md:w-2/3`.

### 4.2 SkyMap SVG 크기

```typescript
const sizes = {
  mobile: 360,    // 모바일 기본
  desktop: 600,   // md 이상
};
```

`viewBox` 기반 + `width: 100%; max-width: 600px;`로 반응형.

---

## 5. 접근성 (NFR-5)

### 5.1 WCAG 2.1 AA 대비

다크 배경 `#0f172a` 위:
- 흰색 텍스트 (`#ffffff`) — 대비비 16.7:1 ✅
- 별자리 라벨 (`rgba(255,255,255,0.7)`) — 대비 ~11.7:1 ✅
- 토스트 빨간 배경 + 흰색 텍스트 — 대비 ~5:1 ✅

### 5.2 키보드 네비게이션

- 모든 input/select/button은 native HTML 요소 → 자동 tabindex
- 별자리 클릭(SVG `<line>`, `<text>`)은 `role="button"` + `tabIndex={0}` + `onKeyDown` (Enter/Space)
- 토스트 X 버튼: `aria-label="닫기"`

### 5.3 스크린 리더

- SkyMap에 `<title>오늘 밤 별자리 맵</title>` + `<desc>`
- 별 점에는 hover/focus 시 별 이름(proper) `<title>` 표시

---

## 6. 에러 메시지 한국어화 (US-9.1)

```typescript
const ERROR_MESSAGES = {
  NETWORK: "관측 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.",
  VALIDATION: "입력 값을 다시 확인해 주세요.",
  NOT_FOUND_CONSTELLATION: "별자리 정보를 찾을 수 없습니다.",
  GENERIC: "오류가 발생했습니다.",
};

function mapErrorToMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 422) return ERROR_MESSAGES.VALIDATION;
    if (err.status === 404) return ERROR_MESSAGES.NOT_FOUND_CONSTELLATION;
  }
  return ERROR_MESSAGES.NETWORK;
}
```

---

## 7. lastResponse 유지 정책 (FR-9)

- API 호출 시작 → `setLoading(true)` (lastResponse 변경 없음)
- 성공 → `setResponse(res)`, `setError(null)`, `setLoading(false)` — 화면 갱신
- 실패 → `setError(message)`, `setLoading(false)` — **lastResponse 그대로** + Toast 표시

→ 사용자는 빈 화면을 절대 보지 않음.

---

## 8. ConstellationDetail 라이프사이클

| 트리거 | 동작 |
|---|---|
| `selectedCode` null → 'UMa' | useEffect: `apiClient.getConstellation('UMa')` → 카드 렌더 |
| `selectedCode` 'UMa' → 'Leo' | useEffect: `apiClient.getConstellation('Leo')` → 카드 갱신 |
| `selectedCode` 'UMa' → null (X 버튼 / toggle) | 카드 숨김 |
| `selectedCode` 'UMa' → 'UMa' (재클릭 toggle) | store에서 null 처리하여 카드 숨김 |

요청 in-flight 중 새 코드 선택 → 기존 요청은 cleanup으로 응답 무시.

---

## 9. TimeSlider 비활성 조건

```
if (sunset == null || sunrise == null) {
  → 슬라이더 disabled, 메시지: "관측 가능한 시간이 없습니다 (백야/극야)"
}
```

---

## 10. 시간 표기 (한국어)

| 항목 | 형식 |
|---|---|
| Header 시간 | `21:30` (24시간 HH:MM) |
| 일몰/박명 | `19:48` |
| TimeSlider 옆 표시 | `06/07 02:35` (월/일 + HH:MM) — 다음날까지 표시 가능 |
| 달 위상 | `🌖 기우는 달 93%` |

`Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', ... })` 사용.

---

## 11. 변경 영향

| 변경 | 영향 컴포넌트 |
|---|---|
| API 응답 스키마 변경 | `types/api.ts` + 모든 컴포넌트 |
| 디바운스 시간 | `useObserve` 상수 |
| 별 점 크기 | `SkyMap.magToRadius` |
| Bortle 한계등급 표시 | `Controls` (BE 응답값 사용) |
| 색상 팔레트 | Tailwind 클래스 |
