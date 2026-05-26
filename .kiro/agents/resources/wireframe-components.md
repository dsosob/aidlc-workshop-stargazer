# 와이어프레임 공통 컴포넌트 가이드

## 와이어프레임 CSS 기본 스타일

아래 CSS를 `wireframes/components/shared.css`로 생성하여 모든 와이어프레임에서 공유합니다.

```css
/* === Wireframe Base Styles === */
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: system-ui, -apple-system, sans-serif; color: #333; background: #fff; }

/* Layout */
.wf-header { padding: 12px 20px; border-bottom: 2px solid #bdbdbd; background: #f5f5f5; }
.wf-main { padding: 20px; min-height: calc(100vh - 120px); }
.wf-footer { padding: 12px 20px; border-top: 2px solid #bdbdbd; background: #f5f5f5; text-align: center; }
.wf-container { max-width: 1200px; margin: 0 auto; }
.wf-grid { display: grid; gap: 16px; }
.wf-flex { display: flex; gap: 12px; align-items: center; }

/* Components */
.wf-card { border: 2px solid #bdbdbd; border-radius: 8px; padding: 16px; background: #f5f5f5; }
.wf-btn { padding: 10px 20px; border: 2px solid #2196f3; background: #2196f3; color: #fff; border-radius: 4px; cursor: pointer; font-size: 14px; }
.wf-btn--outline { background: transparent; color: #2196f3; }
.wf-input { padding: 10px; border: 2px solid #bdbdbd; border-radius: 4px; width: 100%; font-size: 14px; }
.wf-label { font-size: 12px; font-weight: 600; margin-bottom: 4px; display: block; color: #666; }
.wf-placeholder { background: #e0e0e0; border-radius: 4px; display: flex; align-items: center; justify-content: center; color: #999; }
.wf-nav { display: flex; gap: 16px; list-style: none; }
.wf-nav a { text-decoration: none; color: #333; padding: 8px; }
.wf-table { width: 100%; border-collapse: collapse; }
.wf-table th, .wf-table td { padding: 10px; border: 1px solid #bdbdbd; text-align: left; }
.wf-table th { background: #f5f5f5; font-weight: 600; }
.wf-modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; }
.wf-modal { background: #fff; border-radius: 8px; padding: 24px; min-width: 400px; border: 2px solid #bdbdbd; }
.wf-badge { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 600; }

/* Annotation */
.wf-annotation { background: #fff3cd; border: 1px dashed #ffc107; padding: 8px; margin: 8px 0; font-size: 12px; font-style: italic; }

/* Responsive */
@media (max-width: 768px) {
  .wf-grid { grid-template-columns: 1fr !important; }
  .wf-flex { flex-direction: column; }
}
```

## 컴포넌트 사용 예시

### 네비게이션 바
```html
<header class="wf-header">
  <div class="wf-container wf-flex" style="justify-content: space-between;">
    <strong>[로고]</strong>
    <nav>
      <ul class="wf-nav">
        <li><a href="#">메뉴1</a></li>
        <li><a href="#">메뉴2</a></li>
      </ul>
    </nav>
  </div>
</header>
```

### 카드 그리드
```html
<div class="wf-grid" style="grid-template-columns: repeat(3, 1fr);">
  <div class="wf-card">
    <div class="wf-placeholder" style="height: 120px;">이미지</div>
    <h3 style="margin-top: 12px;">카드 제목</h3>
    <p>카드 설명</p>
  </div>
</div>
```

### 폼
```html
<form>
  <div style="margin-bottom: 12px;">
    <label class="wf-label" for="name">이름</label>
    <input class="wf-input" id="name" type="text" placeholder="이름을 입력하세요">
  </div>
  <button class="wf-btn" type="submit">제출</button>
</form>
```
