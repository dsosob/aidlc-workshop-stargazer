# StarGazer Backend

FastAPI + 직접 구현한 천문 계산 (SPEC.md § 4 알고리즘 그대로).
외부 천문 라이브러리(AstroPy 등) 사용하지 않습니다.

## 디렉토리

```
backend/
├── pyproject.toml
├── astronomy/        # Unit 1 — 천문 계산 순수 함수 (SPEC § 4)
├── tests/            # 단위 + 통합 테스트
├── data/             # → ../data symlink (워크스페이스 루트의 데이터 공유)
│
│ (Unit 2 추가 예정)
├── main.py
├── routers/
├── models/
└── services/
```

## 설치

```bash
cd backend
python -m venv .venv
source .venv/bin/activate         # Windows: .venv\Scripts\activate
pip install -e .[dev]
```

## 데이터 디렉토리 심볼릭 링크 (Unit 2 사용 전 1회 필요)

```bash
# backend/ 디렉토리 안에서
ln -s ../data data
```

(Windows PowerShell: `New-Item -ItemType SymbolicLink -Path data -Target ..\data`)

## 테스트

```bash
# 모든 단위 테스트
pytest

# 특정 모듈만
pytest tests/test_twilight.py -v
```

## 실행 (Unit 2 추가 후)

```bash
uvicorn main:app --reload --port 8000
```
