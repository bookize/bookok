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

## CI와 AI 리뷰, 병합
PR을 열면 CI가 돌고(`static-check` 비밀값 검사, `check` 웹·공용 패키지 빌드·타입·테스트·린트, `mobile-check` 모바일 타입·린트), 같은 시각에 **CodeRabbit**(GitHub 앱, 공개 저장소는 무료)이 변경을 읽고 한국어 **리뷰 스레드**를 남긴다([`docs/ci-ai-review.md`](docs/ci-ai-review.md), 규칙은 [`.coderabbit.yaml`](.coderabbit.yaml)).
- **병합 조건**: 필수 검사(`CodeRabbit` 포함) 통과 + **모든 리뷰 스레드 해결**. 조건이 채워지면 GitHub가 squash로 자동 병합한다. 지적에 동의하면 고쳐서 푸시하고 스레드를 해결(Resolve)하고, 동의하지 않으면 이유를 답글로 남기고 해결한다. CodeRabbit과 대화하려면 댓글에서 `@coderabbitai`를 부른다.
- **리뷰가 시작되지 않으면**(별 10개 미만 저장소는 수동 시작이 필요할 수 있다) PR에 `@coderabbitai review`를 댓글로 남긴다.
- **자동 병합을 막으려면** PR을 draft로 두거나 `no-automerge` 라벨을 단다. 사람이 먼저 확인해야 하는 PR(큰 변경, 계획 문서, 방향이 정해지지 않은 작업)에는 처음부터 라벨을 단다. draft는 리뷰도 하지 않는다. base가 `main`이 아닌 쌓은 PR은 자동 병합하지 않는다.
- 병합 커밋 제목은 PR 제목이므로 `feat: ... (#이슈)` 형식으로 쓴다. PR 본문은 리뷰가 의도를 파악하는 근거이니 [PR 템플릿](.github/PULL_REQUEST_TEMPLATE.md)대로 배경·변경·검증·확인하지 못한 것을 적는다. 본문과 댓글에는 비밀값·회원 데이터를 적지 않는다(리뷰를 위해 외부 서비스로 전달된다).
- fork에서 온 PR은 자동 병합하지 않는다. 모바일 앱(`apps/mobile`) 변경은 `mobile-check`(타입·린트)를 통과해야 한다. 로컬에서는 `cd apps/mobile && npx tsc --noEmit && npx expo lint`.
