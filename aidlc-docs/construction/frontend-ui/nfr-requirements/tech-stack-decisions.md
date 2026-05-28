# Tech Stack Decisions — Unit 3 `frontend-ui`

## 1. 채택 기술 (확정)

| 분류 | 기술 | 버전 | 근거 |
|---|---|---|---|
| 언어 | TypeScript | ^5.6 | 정적 타입, Pydantic 미러링 |
| UI 프레임워크 | **React** | ^18.3 | SPEC § 2 명시 |
| 빌드 도구 | **Vite** | ^5.4 | SPEC § 2 명시, dev 빠름 |
| Vite plugin | @vitejs/plugin-react | ^4.3 | (자동) |
| 스타일 | **Tailwind CSS** | ^3.4 | SPEC § 2 명시 |
| PostCSS | postcss + autoprefixer | latest | Tailwind 빌드 |
| 글로벌 상태 | **Zustand** | ^5.0 | Q-A=B 결정 |
| Node | 20+ LTS | — | Vite/Tailwind 호환 |

## 2. 채택 안 하는 기술

| 후보 | 제외 근거 |
|---|---|
| Next.js / Remix | 단일 페이지 SPA로 충분 |
| Redux / Recoil / Jotai | Zustand로 결정 (Q-A=B) |
| TanStack Query | 단순 fetch + Zustand로 충분 (Q-D=A) |
| axios | 브라우저 fetch + 얇은 래퍼 (Q-D=A) |
| D3.js / Plotly | 순수 SVG JSX (Q-C=A) |
| react-router | 단일 페이지, 라우팅 없음 |
| styled-components / emotion | Tailwind utility로 충분 |
| Vitest / Jest | Q-9=B (FE 자동 테스트 제외) |
| Storybook | 워크샵 범위 외 |
| ESLint / Prettier | 워크샵 범위 외 (선택 — 코드 길이 제한) |

> ESLint/Prettier는 추가하지 않지만 코드 스타일은 일관성 유지 (2-space indent, single quotes).

## 3. package.json 기본 구조

```json
{
  "name": "stargazer-frontend",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "zustand": "^5.0.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0",
    "tailwindcss": "^3.4.0",
    "typescript": "^5.6.0",
    "vite": "^5.4.0"
  }
}
```

## 4. 빌드 / 실행 명령

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
# (BE는 별도: cd backend && .venv/bin/uvicorn main:app)
npm run build        # 프로덕션 빌드 (선택)
npm run typecheck    # tsc --noEmit
```

## 5. 영향 분석

| 항목 | 영향 |
|---|---|
| 설치 시간 | 약 30~60초 (node_modules ~250MB) |
| dev 시작 | < 5초 |
| 번들 크기 (production) | ~150KB gzipped 예상 (React + Zustand + 직접 코드) |
| 메모리 | dev: ~200MB, prod 정적 파일만 |

## 6. NFR ↔ 기술 매핑

| NFR | 기술 |
|---|---|
| NFR-1 맵 갱신 ≤ 1초 | Vite HMR + Zustand (가벼운 store) + React 18 동시성 |
| NFR-4 다크 테마, 모바일 | Tailwind utility |
| NFR-5 접근성 | React 18 + native HTML |
| NFR-7 의존성 정책 | 위 7개만 |
| 타입 안전성 | TypeScript strict + types/api.ts |

## 7. CSS / Tailwind 설정

`tailwind.config.js`:

```javascript
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      // 다크 테마 색상 명시 (직접 사용)
    },
  },
  plugins: [],
}
```

다크 테마는 `darkMode: 'class'` 사용 안 함. 기본 색상이 다크이므로 `bg-slate-900` 등 직접 사용.

## 8. Vite 설정

`vite.config.ts`:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
```

API 프록시 사용 안 함 — Backend가 CORS 직접 처리하므로 `http://localhost:8000`을 직접 호출.
