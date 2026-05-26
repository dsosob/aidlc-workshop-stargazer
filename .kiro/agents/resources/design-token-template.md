# 디자인 토큰 매핑 템플릿

## 토큰 카테고리

### Colors
```
| Figma Token | CSS Variable | Value | Status |
|-------------|-------------|-------|--------|
| Primary/500 | --color-primary | #2196F3 | ✅ Match |
| Primary/100 | --color-primary-light | #BBDEFB | ✅ Match |
| Error/500 | --color-error | #F44336 | ⚠️ Mismatch |
```

### Typography
```
| Figma Token | CSS Variable | Figma Value | Code Value | Status |
|-------------|-------------|-------------|------------|--------|
| Heading/H1 | --font-h1 | 32px/700 | 32px/700 | ✅ |
| Body/Regular | --font-body | 16px/400 | 14px/400 | ⚠️ |
```

### Spacing
```
| Figma Token | CSS Variable | Value | Status |
|-------------|-------------|-------|--------|
| Spacing/XS | --spacing-xs | 4px | ✅ |
| Spacing/SM | --spacing-sm | 8px | ✅ |
| Spacing/MD | --spacing-md | 16px | ✅ |
| Spacing/LG | --spacing-lg | 24px | ✅ |
| Spacing/XL | --spacing-xl | 32px | ✅ |
```

### Border Radius
```
| Figma Token | CSS Variable | Value | Status |
|-------------|-------------|-------|--------|
| Radius/SM | --radius-sm | 4px | ✅ |
| Radius/MD | --radius-md | 8px | ✅ |
| Radius/LG | --radius-lg | 16px | ✅ |
| Radius/Full | --radius-full | 9999px | ✅ |
```

### Shadows
```
| Figma Token | CSS Variable | Value | Status |
|-------------|-------------|-------|--------|
| Shadow/SM | --shadow-sm | 0 1px 2px rgba(0,0,0,0.1) | ✅ |
| Shadow/MD | --shadow-md | 0 4px 6px rgba(0,0,0,0.1) | ✅ |
```

## 상태 범례
- ✅ Match: Figma와 코드 값이 일치
- ⚠️ Mismatch: 값이 다름 (수정 필요)
- ❌ Missing: 한쪽에만 존재
- 🆕 New: 새로 추가된 토큰
