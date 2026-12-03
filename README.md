# 📚 북콕 (Book,ok)

**책을 읽는 모든 사람을 위한 독서 기록 앱.** 읽은 책을 검색해 날짜·평점·서평으로 기록하고, 연·월·카테고리별 통계로 나의 독서를 돌아본다.

> 유아동 대상 서비스는 **북콕 키즈**로 운영된다.

## 현재 상태 — P0 (기반 구성)
- [x] 기획 확정 ([docs/plan.md](docs/plan.md))
- [x] 모노레포 골격, 공용 스키마(`@bookok/shared`), API 골격(`/healthz`, `/v1/categories`, `/v1/me`)
- [x] 초기 DB 스키마 + RLS (`apps/api/migrations/0001_init.sql`)
- [ ] Google Cloud 프로젝트 구성 ([infra/README.md](infra/README.md)) — 계정 수령 대기
- [ ] P1: 북콕 키즈 UI 이식 (`apps/web`)

## 기술 스택
Next.js 16 · Capacitor 8 · Tailwind v4 · Hono · PostgreSQL 16 (Cloud SQL) · Firebase Auth · Cloud Run · Secret Manager · OpenAI

## 시작하기
```bash
npm install
npm run build -w @bookok/shared
npm test
npm run dev:api
```
작업 규칙은 [AGENTS.md](AGENTS.md).
