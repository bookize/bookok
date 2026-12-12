# 북콕 — 서비스 지침서 (에이전트·개발자용)

> 이 폴더(`bookok`)는 **북콕**(모든 독서인을 위한 독서 기록 서비스)만 다룬다. 작업 전에 이 문서와 [`AGENTS.md`](../AGENTS.md)를 먼저 읽는다. 기획 상세는 [`plan.md`](plan.md), 디자인은 [`Design.md`](Design.md), 인프라는 [`../infra/README.md`](../infra/README.md).
> 최종 갱신: 2026-12-04

## 1. 서비스 지도 (두 서비스는 완전히 분리되어 있다)
| | **북콕** (이 폴더) | **북콕 키즈** (형제 서비스) |
| :--- | :--- | :--- |
| 대상 | 모든 독서인(성인) | 유아·초등 자녀를 둔 학부모, 어린이 |
| 폴더 / 저장소 | `bookok` / `bookok-e/bookok-app` (비공개) | `bookok_kids` / `s-zuni/book-ok` |
| 앱 ID | `com.bookok.reader` | `com.bookok.kr` |
| 백엔드 | 공용 백엔드 `bookok-api`(Cloud Run + Cloud SQL PostgreSQL 16, 서울) | Supabase(전환기) |
| 로그인 | Firebase Auth (구글·애플) | Supabase Auth |
| 웹 | `app.bookok.kr` (Vercel 프로젝트 `bookok-reader`) | `www.bookok.kr` (Vercel 프로젝트 `book-ok`) |

- 앱·로그인·데이터가 각각 별도다. 같은 구글/애플 계정으로 로그인할 수는 있지만 회원 DB는 공유하지 않는다.
- 북콕의 마이페이지에는 **북콕 키즈 바로가기 카드(이동 링크)만** 있다(`apps/web/src/features/kids-link`). 자녀 정보·자녀 독서 기록은 **절대 가져오거나 보여주지 않는다.**
- 공개 웹 `bookok.kr`(루트 도메인)은 앞으로 랜딩 + 도서 추천 페이지로 쓸 예정이다(§6).

## 2. 작업 경계 (에이전트가 지켜야 할 것)
1. **이 폴더 안에서만 작업한다.** 키즈 폴더(`bookok_kids`)는 읽을 수는 있어도 **수정하지 않는다.** 키즈 쪽 변경이 필요하면 그 폴더에서 따로 작업하고 PR도 따로 올린다.
2. **키즈 코드·Supabase 의존성을 가져오지 않는다.** `@supabase/*` import 금지(CI가 검사). 키즈 화면을 참고해 옮길 때는 데이터 계층을 이 서비스의 API(bookok-api)로 바꾼다.
3. **키즈 서비스의 데이터·키·계정에 접근하지 않는다.** Supabase 프로젝트, 키즈 API 키, 자녀 데이터는 이 서비스와 무관하다.
4. **`www.bookok.kr`·`bookok.kr` 같은 기존 도메인의 DNS·Vercel 설정을 임의로 바꾸지 않는다.** `www.bookok.kr`은 설치된 키즈 앱이 서버로 쓰고 있다. 새 도메인 설정은 사용자 확인 뒤에 한다.
5. 아동 대상 기능(자녀 관리, 아동 독서 기록 등)은 이 서비스에 만들지 않는다.

## 3. 제품 범위 (v1)
- 탭: 홈 | 추천 | AI 사서 | **기록** | MY. (키즈의 커뮤니티 탭은 없다.)
- **기록**: 책 검색 → 읽은 날짜·평점(0.5~5, 0.5 단위)·서평(선택, 2000자) 저장. 서재(목록·필터·수정·삭제)와 통계(연/월/전체, 카테고리별, 평점 분포).
- 도서 데이터: YES24 Open API(검색·상세·베스트셀러). 15개 표준 카테고리로 매핑(`packages/shared/src/books.ts`).
- 구현 상태: 홈·검색·도서 상세·기록·통계·MY(계정 삭제, 키즈 바로가기) 완료. 추천·AI 사서는 자리표시(ComingSoon).

## 4. 기술 구조
- 모노레포(npm workspaces): `apps/web`(Next.js 16 + Capacitor 8, FSD `app → widgets → features → shared`), `packages/shared`(zod 스키마·카테고리·날짜), `infra`. 백엔드는 별도 저장소의 공용 `bookok-api`다.
- API: 앱은 공용 백엔드 **bookok-api**(FastAPI, Cloud Run)를 직접 부른다. `/api/books/*`(공개, YES24 프록시), `/api/reading-records`·`/api/stats`·`/api/me`(Firebase ID 토큰 필수). 오류는 `{"error": "<코드>"}`로 오고 앱이 `apps/web/src/shared/api/errors.ts`에서 한글 문구로 바꾼다. 계약의 기준은 bookok-api의 `openapi.json`이다. 옛 Hono API(`apps/api`)는 제거했다(커밋 `b38dd29`에서 볼 수 있다).
- DB: 이 저장소에는 없다. 스키마·마이그레이션과 사용자 데이터 격리(`user_id` 조건·RLS)는 bookok-api가 맡는다.
- 웹/앱 빌드: `build:web`(SSR) 과 `build:app`(Capacitor 정적 export) 둘 다 깨지 않는다. 동적 라우트 없이 쿼리 파라미터(`/book?isbn=`) + `Suspense` 안의 `useSearchParams`.
- 날짜는 KST 달력 날짜(`todayKst()`), 비밀값은 앱에 두지 않고(서버의 Secret Manager), 외부 API는 bookok-api에서만 호출.

## 5. 배포·운영
- GCP 프로젝트 `bookok-491905`(개발), 리전 `asia-northeast3`. 운영(`bookok-prod`)은 출시 2~3주 전에 같은 스크립트(`infra/bootstrap-gcp.ps1`)로 만든다.
- API: bookok-api 저장소가 배포한다. 이 저장소에는 API 배포 워크플로가 없다. 서비스 계정 키 파일을 만들지 않는다.
- 웹: Vercel `bookok-reader`. Hobby 요금제에서는 비공개 조직 저장소 Git 연동이 불가해 **Vercel CLI로 배포**한다(루트 `vercel.json`).
- 비밀값(`YES24_API_KEY`, `OPENAI_API_KEY`, `LIBRARY_API_KEY`)은 bookok-api가 쓰며 소유자가 콘솔에서 직접 넣는다. 이 저장소에는 비밀값이 없다. 채팅·문서·로그에 적지 않는다.

## 6. 미결정·진행 중 (2026-12-04 기준)
- 공개 웹 `bookok.kr` 랜딩+도서 추천 페이지의 방식은 **결정 전**이다(루트 도메인만 분리 / 경로 분기 / 키즈 앱 내장 전환 후 `www` 정리). 키즈 앱이 `www`를 쓰고 있어 결정 전에는 건드리지 않는다.
- 두 서비스 간 계정 연결(구글/애플 고유 ID 기준)은 설계만 논의됐고 **미구현**이다.
- `app.bookok.kr` DNS(`A app 76.76.21.21`, Cloudflare)와, bookok-api의 YES24 키·`CORS_ORIGINS`(웹·Capacitor 출처) 설정이 필요하다. 북콕 키즈 iOS 스토어 주소는 `NEXT_PUBLIC_KIDS_IOS_URL`로 주입한다(없으면 웹 주소로 이동).
- 애플 로그인(Apple Developer 설정), 네이티브 `android/`·`ios/` 폴더와 Firebase 앱 등록, 추천·AI 사서, 약관·개인정보 처리방침은 아직이다.
