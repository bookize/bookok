# infra — Google Cloud 구성

> 상태 (2026-12-03): **dev 구성 진행 중.** Cloud SQL, Secret Manager, 서비스 계정, GitHub Variables는 dev에 구성됨. 미완료 항목은 §4 참고. 이후 Terraform으로 옮긴다.
>
> **변경 (2026-12-12): 백엔드가 공용 `bookok-api`(`bookize/bookok-api`)로 통합되어 이 저장소의 API 서비스(Hono `apps/api`)와 그 배포·이미지 워크플로를 제거했다.**
>
> **주의 — 같은 GCP 프로젝트(`bookok-491905`)의 자원 중 Cloud SQL `bookok-dev-db`, Artifact Registry `bookok`, Secret Manager의
> `DATABASE_URL`·`YES24_API_KEY`·`OPENAI_API_KEY`·`LIBRARY_API_KEY`는 `bookok-api`가 지금 실제로 쓴다**(`bookok-api`의 `docs/07-operations.md`). 지우거나 바꾸지 않는다.
> 이 저장소에서 더는 쓰지 않는 것은 Hono 전용이던 것뿐이다: 서비스 계정 `api-gateway@`(`bookok-api`의 Cloud Run 런타임 계정이 아닌지 확인하기 전에는 지우지 않는다),
> 삭제한 워크플로가 쓰던 `deployer@`·WIF 풀 `github`, GitHub 변수 `GCP_*`·`DEPLOY_API_ON_PUSH`.

## 0. 스크립트로 한 번에
```powershell
./infra/bootstrap-gcp.ps1 -ProjectId <프로젝트 ID>   # 여러 번 실행해도 안전, Cloud SQL은 만들지 않음
```
API 활성화, Artifact Registry, 서비스 계정, **빈** Secret Manager 항목, GitHub Actions 연결(WIF)을 만든다.
출력되는 값은 GitHub **Repository variables**(비밀 아님)로 등록한다: `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_WIF_PROVIDER`, `GCP_DEPLOYER_SERVICE_ACCOUNT`, `GCP_RUNTIME_SERVICE_ACCOUNT`.

## 1. 프로젝트
| 프로젝트 ID | 용도 |
| :--- | :--- |
| `bookok-491905` | 개발·QA (dev, 실제 ID) |
| `bookok-prod` | 운영 (예정) |

리전은 모두 `asia-northeast3`(서울).
- 계획 초안의 `bookok-dev`는 쓰지 않는다. 실제 dev 프로젝트 ID는 `bookok-491905`이며 생성 후 변경할 수 없다.

## 2. 체크리스트 (프로젝트마다)
- [ ] 결제 계정 연결 + 예산 알림 (월 3만 / 5만 / 10만 원) — **예산 알림 미설정**
- [ ] API 활성화: `run`, `sqladmin`, `secretmanager`, `artifactregistry`, `iamcredentials`, `cloudscheduler`, `identitytoolkit`
- [ ] Firebase 프로젝트 연결 → iOS(`com.bookok.reader`)·Android·Web 앱 등록, Auth 공급자 Google·Apple 활성
- [x] (dev) Cloud SQL for PostgreSQL 16, Enterprise, 가장 작은 인스턴스 `bookok-dev-db` (§3)
  - prod: 자동 백업 7일 + PITR / dev: 야간 중지 스케줄
  - [x] (dev) DB `bookok` 생성, 앱 사용자 `bookok_app`
  - (폐기) 옛 Hono 스키마 `apps/api/migrations/0001`은 적용하지 않고 제거했다. DB 스키마는 bookok-api(Alembic)가 관리한다.
- [ ] Artifact Registry 저장소 `bookok` (Docker)
- [x] (dev) Secret Manager: `DATABASE_URL`, `DB_ROOT_PASSWORD`, `YES24_API_KEY`, `OPENAI_API_KEY`, `LIBRARY_API_KEY` (§3)
- [ ] 서비스 계정
  - `api-gateway@` : Cloud SQL Client, `DATABASE_URL` Accessor (dev 부여 완료). 옛 Hono Cloud Run 런타임용. `bookok-api`가 이 계정으로 도는지 확인 전에는 지우지 않는다
  - `deployer@` : Cloud Run Admin, Artifact Registry Writer, `api-gateway@`에 대한 Service Account User
- [x] GitHub Actions용 Workload Identity Federation (풀 `github`, 공급자 조건 `assertion.repository == 'bookok-e/bookok-app'`) → `deployer@`
- (제거) Cloud Run 서비스 `api`: 이 저장소에는 API 서비스가 없다(`deploy-api.yml` 삭제).

## 3. 현재 구성 (dev: `bookok-491905`)
- **Cloud SQL `bookok-dev-db`**: PostgreSQL 16, Enterprise, db-f1-micro, SSD 10GB, 단일 존. **공용 백엔드 `bookok-api`가 쓰는 DB다(지우지 않는다)**
  - 자동 백업 매일 03:00 KST (UTC 18:00), 삭제 보호 ON
  - 공인 IP는 있으나 승인된 네트워크(authorized networks)는 없음. Cloud Run은 Cloud SQL 커넥터 Unix 소켓(`/cloudsql/bookok-491905:asia-northeast3:bookok-dev-db`)으로 접속
  - DB `bookok`, 앱 사용자 `bookok_app`. 비밀번호는 Secret Manager에만 둔다 (문서·Git 기록 금지)
- **Secret Manager** (`bookok-api`가 함께 쓴다)
  - `DATABASE_URL`: 소켓 형식, 버전 1 유효
  - `DB_ROOT_PASSWORD`: postgres 관리자. 마이그레이션·관리 작업에만 사용, 런타임에는 주입하지 않음
  - `YES24_API_KEY`, `OPENAI_API_KEY`, `LIBRARY_API_KEY`: 값은 오너가 콘솔에서 직접 입력
- **웹 (Vercel)**
  - 프로젝트 `bookok-reader` (team `szunis-projects`, Hobby 플랜), 도메인 `app.bookok.kr` 연결
  - Cloudflare DNS: `A app 76.76.21.21`, DNS only (프록시 끔) — 설정됨, SSL 발급됨 (2026-12-06 확인)
  - Firebase 공개 키는 Vercel 환경변수(Production, Preview)에 설정됨
  - `NEXT_PUBLIC_API_BASE_URL`은 bookok-api 주소로 설정(경로는 `/api/...`). 서버의 `CORS_ORIGINS`에 웹·Capacitor 출처가 필요하다
  - 배포: Hobby 플랜은 private 조직 레포의 GitHub 자동 배포 불가 → 레포 루트에서 `vercel deploy` / `vercel deploy --prod` (루트 `vercel.json`이 `@bookok/shared` → `@bookok/web` 순으로 빌드). 또는 Vercel 토큰을 쓰는 GitHub Actions 워크플로 (아직 미추가)
- **GitHub 저장소 Variables** (시크릿 아님, 2026-12-03 등록): `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_WIF_PROVIDER`, `GCP_DEPLOYER_SERVICE_ACCOUNT`, `GCP_RUNTIME_SERVICE_ACCOUNT`

## 4. 미완료 / TODO
- 결제 예산 알림 설정
- 결제 크레딧 잔액 확인 (콘솔에서만 확인 가능, CLI 조회 불가)
- Vercel 토큰 기반 GitHub Actions 웹 배포 워크플로 추가 (선택)
- Firebase 앱 등록(iOS·Android·Web)과 Apple 로그인 설정
- 운영(`bookok-prod`) 프로젝트 생성 (출시 2~3주 전)
- Vercel `NEXT_PUBLIC_API_BASE_URL`을 bookok-api 주소로 설정 (2026-12-06에 값은 설정했으나 옛 Hono 서비스 주소였을 수 있어 `bookok-api` 주소인지 확인)
- 서비스 계정 `api-gateway@`, `deployer@`·WIF, GitHub 변수 `GCP_*`·`DEPLOY_API_ON_PUSH`가 `bookok-api` 쪽에서 쓰이는지 확인한 뒤 정리 여부 결정. Cloud SQL·시크릿·Artifact Registry는 `bookok-api`가 쓰므로 정리 대상이 아니다

## 5. 하지 않는 것
- 서비스 계정 **키 파일(JSON) 발급 금지.** 배포는 WIF, 런타임은 Cloud Run 서비스 계정을 쓴다.
- `*.tfstate`, `*.tfvars`는 커밋하지 않는다 (`.gitignore` 처리됨). Terraform state는 GCS 버킷에 둔다.
- 비밀번호·API 키·`DATABASE_URL` 값을 문서, 이슈, 로그에 적지 않는다.

## 6. 도메인 구조
| 주소 | 대상 |
| :--- | :--- |
| `bookok.kr`, `www.bookok.kr` | 북콕 키즈 (Vercel, **변경 금지** — 설치된 키즈 앱이 `www.bookok.kr`을 서버 주소로 사용) |
| `app.bookok.kr` | 북콕 웹 (Vercel 새 프로젝트, Root Directory `apps/web`) |
| `api.bookok.kr` | 북콕 API (선택. 기본은 Cloud Run `run.app` 주소) |

DNS는 Cloudflare. 새 레코드만 추가하고 기존 `@`, `www`는 건드리지 않는다. 쿠키는 `Domain=.bookok.kr`로 설정하지 않는다.

## 7. API 배포
제거했다. API(bookok-api)의 배포는 그 저장소(`bookize/bookok-api`)가 맡는다. 이 저장소에는 API 배포 워크플로가 없다.
