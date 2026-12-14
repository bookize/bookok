# 북콕(Book,ok) — AI 에이전트·개발자 작업 규칙

모든 독서인을 위한 독서 기록 앱. 유아동 서비스 **북콕 키즈**(`s-zuni/book-ok`, Supabase)와는 코드·인프라·계정이 완전히 분리되어 있다.

- **필독**: [`docs/service-guide.md`](docs/service-guide.md) (서비스 지도·작업 경계·미결정 사항)
- 기획: [`docs/plan.md`](docs/plan.md) · 디자인: [`docs/Design.md`](docs/Design.md) · 인프라: [`infra/README.md`](infra/README.md)

## 구조 (npm workspaces 모노레포)
> 백엔드는 이 저장소가 아니라 공용 백엔드 **bookok-api**(`bookize/bookok-api`, FastAPI)가 맡는다. 앱은 그 API(`/api/*`)를
> 직접 호출하고, 계약의 기준은 bookok-api의 `openapi.json`이다. 옛 Hono API(`apps/api`)는 제거했다(커밋 `b38dd29`에서 볼 수 있다).

| 경로 | 내용 |
| :--- | :--- |
| `apps/web` | Next.js 16 + Capacitor 8 앱 (FSD: `app → widgets → features → shared` 단방향) |
| `packages/shared` | 앱 공용 zod 스키마(bookok-api 응답 모양)와 거기서 파생한 타입, 카테고리, 날짜 유틸 |
| `infra` | Google Cloud 구성 (Terraform 예정). 백엔드 이전으로 일부는 더 쓰지 않는다([`infra/README.md`](infra/README.md)) |

## 반드시 지킬 것
0. **서비스 경계.** 이 폴더(`bookok`)는 북콕 전용이다. 형제 서비스 폴더 `bookok_kids`(Supabase)는 수정하지 않고, 자녀 데이터·키즈 계정에 접근하지 않는다. 키즈 바로가기는 이동 링크만 둔다. 기존 도메인(`www.bookok.kr` 등)은 사용자 확인 없이 바꾸지 않는다.
1. **사용자 식별은 서버가 한다.** 앱은 Firebase ID 토큰만 보내고(`shared/api/client.ts`) user id를 보내지 않는다. 사용자 데이터 격리(`user_id` 조건과 RLS)는 bookok-api가 책임진다.
2. **비밀값은 앱에 두지 않는다.** OpenAI·YES24·정보나루 키와 DB 비밀번호를 코드·Git·프론트 번들에 두지 않는다. 외부 API 호출은 bookok-api에서만 한다. 서비스 계정 키 파일을 만들지 않는다.
3. **날짜는 KST 달력 날짜.** 독서 기록의 `read_date`는 `date` 타입이고, 통계는 `read_date` 기준이다. 오늘 날짜는 `todayKst()`를 쓴다.
4. **Supabase 의존성 금지.** 키즈에서 코드를 가져올 때 `@supabase/*` import를 남기지 않는다(CI가 검사).
5. **웹(SSR)과 앱(static export) 양쪽 빌드를 깨지 않는다.** 네이티브 API는 `Capacitor.isNativePlatform()` 확인 후 호출.
6. **이 저장소에는 DB가 없다.** 스키마·마이그레이션은 bookok-api(Alembic)가 관리한다.
7. 작업 후 `npm run typecheck && npm test`.

## 명령
```bash
npm install
npm run build -w @bookok/shared   # 공용 패키지 먼저 빌드
npm run typecheck
npm test
# 서버는 bookok-api 저장소에서: uv run uvicorn app.main:app --port 8080  (CORS_ORIGINS에 http://localhost:3000 포함)
npm run dev -w @bookok/web          # http://localhost:3000
npm run lint -w @bookok/web
npm run build:web -w @bookok/web    # SSR
npm run build:app -w @bookok/web    # Capacitor 정적 export (out/)
```

## CI와 병합
PR을 열면 CI(`check`: 빌드·타입체크·테스트·린트·웹/앱 빌드)가 돌고, **통과하면 자동으로 squash 병합**된다(bookok-api와 같은 절차). 병합 커밋 제목은 PR 제목이므로 `feat: ... (#이슈)` 형식으로 쓴다.
- **자동 병합을 막으려면** PR을 draft로 두거나 `no-automerge` 라벨을 단다. draft를 해제하거나 라벨을 떼면 CI가 다시 돌고 통과 시 병합된다. 사람이 먼저 확인해야 하는 PR(큰 변경, 계획 문서, 방향이 정해지지 않은 작업)에는 처음부터 라벨을 단다.
- 병합 직전에 draft·라벨을 다시 확인하고, 테스트한 커밋만 병합한다(그 사이 새 커밋이 푸시되면 병합하지 않는다). 충돌 등으로 병합하지 못하면 CI 로그에 경고만 남기니 직접 병합한다.
- **병합 버튼은 막지 못한다.** 이 저장소는 비공개·무료 플랜이라 브랜치 보호(필수 검사)를 쓸 수 없어, CI가 끝나기 전에 직접 병합하는 것은 막지 못한다. 강제하려면 GitHub Team 플랜이나 공개 저장소가 필요하다(bookok-api는 공개라 ruleset의 필수 검사로 막는다).
- 워크플로의 토큰으로 병합하면 main의 push CI는 다시 돌지 않는다. 승인(리뷰)은 요구하지 않는다.
