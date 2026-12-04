# 북콕(Book,ok) — AI 에이전트·개발자 작업 규칙

모든 독서인을 위한 독서 기록 앱. 유아동 서비스 **북콕 키즈**(`s-zuni/book-ok`, Supabase)와는 코드·인프라·계정이 완전히 분리되어 있다.

- **필독**: [`docs/service-guide.md`](docs/service-guide.md) (서비스 지도·작업 경계·미결정 사항)
- 기획: [`docs/plan.md`](docs/plan.md) · 디자인: [`docs/Design.md`](docs/Design.md) · 인프라: [`infra/README.md`](infra/README.md)

## 구조 (npm workspaces 모노레포)
| 경로 | 내용 |
| :--- | :--- |
| `apps/web` | Next.js 16 + Capacitor 8 앱 (FSD: `app → widgets → features → shared` 단방향) |
| `apps/api` | Cloud Run API (Hono + TypeScript), `migrations/*.sql` |
| `packages/shared` | 앱·API 공용 zod 스키마, 카테고리, 날짜 유틸 |
| `infra` | Google Cloud 구성 (Terraform 예정) |

## 반드시 지킬 것
0. **서비스 경계.** 이 폴더(`bookok`)는 북콕 전용이다. 형제 서비스 폴더 `bookok_kids`(Supabase)는 수정하지 않고, 자녀 데이터·키즈 계정에 접근하지 않는다. 키즈 바로가기는 이동 링크만 둔다. 기존 도메인(`www.bookok.kr` 등)은 사용자 확인 없이 바꾸지 않는다.
1. **사용자 데이터 쿼리는 `withUser()`로만.** API는 Firebase ID 토큰에서 얻은 사용자만 신뢰하고, 트랜잭션마다 `app.user_id`를 걸어 RLS가 한 번 더 막게 한다. 클라이언트가 보낸 user id는 믿지 않는다.
2. **비밀값은 Secret Manager.** OpenAI·YES24·정보나루 키와 DB 비밀번호를 코드·Git·프론트 번들에 두지 않는다. 외부 API 호출은 `apps/api`에서만 한다. 서비스 계정 키 파일을 만들지 않는다.
3. **날짜는 KST 달력 날짜.** 독서 기록의 `read_date`는 `date` 타입이고, 통계는 `read_date` 기준이다. 오늘 날짜는 `todayKst()`를 쓴다.
4. **Supabase 의존성 금지.** 키즈에서 코드를 가져올 때 `@supabase/*` import를 남기지 않는다(CI가 검사).
5. **웹(SSR)과 앱(static export) 양쪽 빌드를 깨지 않는다.** 네이티브 API는 `Capacitor.isNativePlatform()` 확인 후 호출.
6. **DB 변경은 새 마이그레이션 파일로.** 기존 파일을 수정하지 않는다. 외래 키에는 인덱스를 둔다.
7. 작업 후 `npm run typecheck && npm test`.

## 명령
```bash
npm install
npm run build -w @bookok/shared   # 공용 패키지 먼저 빌드
npm run typecheck
npm test
npm run dev:api                     # http://localhost:8080/healthz
npm run dev -w @bookok/web          # http://localhost:3000
npm run lint -w @bookok/web
npm run build:web -w @bookok/web    # SSR
npm run build:app -w @bookok/web    # Capacitor 정적 export (out/)
```
