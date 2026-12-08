# infra — Google Cloud 구성

> 상태 (2026-12-03): **dev 구성 진행 중.** Cloud SQL, Secret Manager, 서비스 계정, GitHub Variables는 dev에 구성됨. 미완료 항목은 §4 참고. 이후 Terraform으로 옮긴다.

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
  - [ ] (dev) `apps/api/migrations/0001` 미적용. 적용 후 앱 사용자에게 권한 부여 (계획 초안의 `bookok_api` 대신 실제 사용자명 `bookok_app` 사용)
- [ ] Artifact Registry 저장소 `bookok` (Docker)
- [x] (dev) Secret Manager: `DATABASE_URL`, `DB_ROOT_PASSWORD`, `YES24_API_KEY`, `OPENAI_API_KEY`, `LIBRARY_API_KEY` (§3)
- [ ] 서비스 계정
  - `api-gateway@` : Cloud SQL Client, `DATABASE_URL` Accessor (dev 부여 완료)
  - `deployer@` : Cloud Run Admin, Artifact Registry Writer, `api-gateway@`에 대한 Service Account User
- [x] GitHub Actions용 Workload Identity Federation (풀 `github`, 공급자 조건 `assertion.repository == 'bookok-e/bookok-app'`) → `deployer@`
- [ ] Cloud Run 서비스 `api` (Cloud SQL 연결, min-instances 0)
  - 배포 시 `--add-cloudsql-instances bookok-491905:asia-northeast3:bookok-dev-db`, `--set-secrets DATABASE_URL=DATABASE_URL:latest` 필요 → `deploy-api.yml` 수정 TODO (워크플로는 아직 미수정)

## 3. 현재 구성 (dev: `bookok-491905`)
- **Cloud SQL `bookok-dev-db`**: PostgreSQL 16, Enterprise, db-f1-micro, SSD 10GB, 단일 존
  - 자동 백업 매일 03:00 KST (UTC 18:00), 삭제 보호 ON
  - 공인 IP는 있으나 승인된 네트워크(authorized networks)는 없음. Cloud Run은 Cloud SQL 커넥터 Unix 소켓(`/cloudsql/bookok-491905:asia-northeast3:bookok-dev-db`)으로 접속
  - DB `bookok`, 앱 사용자 `bookok_app`. 비밀번호는 Secret Manager에만 둔다 (문서·Git 기록 금지)
- **Secret Manager**
  - `DATABASE_URL`: 소켓 형식, 버전 1 유효
  - `DB_ROOT_PASSWORD`: postgres 관리자. 마이그레이션·관리 작업에만 사용, 런타임에는 주입하지 않음
  - `YES24_API_KEY`, `OPENAI_API_KEY`, `LIBRARY_API_KEY`: 값은 오너가 콘솔에서 직접 입력
  - `RECOMMEND_API_SECRET`: `bookok-api`의 `GATEWAY_SHARED_SECRET`과 **같은 값**. 직접 만든 임의 문자열(`openssl rand -hex 32`)을 오너가 콘솔에서 입력한다. 개발·운영은 서로 다른 값, 문서·채팅·Git 기록 금지. 한쪽만 바꾸면 추천이 전부 실패하므로 교체할 때는 양쪽을 같이 바꾼다
- **웹 (Vercel)**
  - 프로젝트 `bookok-reader` (team `szunis-projects`, Hobby 플랜), 도메인 `app.bookok.kr` 연결
  - Cloudflare DNS 필요: `A app 76.76.21.21`, DNS only (프록시 끔) — 미설정
  - Firebase 공개 키는 Vercel 환경변수(Production, Preview)에 설정됨
  - `NEXT_PUBLIC_API_BASE_URL`은 Cloud Run URL 생성 후 설정
  - 배포: Hobby 플랜은 private 조직 레포의 GitHub 자동 배포 불가 → 레포 루트에서 `vercel deploy` / `vercel deploy --prod` (루트 `vercel.json`이 `@bookok/shared` → `@bookok/web` 순으로 빌드). 또는 Vercel 토큰을 쓰는 GitHub Actions 워크플로 (아직 미추가)
- **GitHub 저장소 Variables** (시크릿 아님, 2026-12-03 등록): `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_WIF_PROVIDER`, `GCP_DEPLOYER_SERVICE_ACCOUNT`, `GCP_RUNTIME_SERVICE_ACCOUNT`

## 4. 미완료 / TODO
- `apps/api/migrations/0001` 을 `bookok-dev-db`에 적용
- 결제 예산 알림 설정
- 결제 크레딧 잔액 확인 (콘솔에서만 확인 가능, CLI 조회 불가)
- `deploy-api.yml`에 Cloud SQL 연결 플래그와 `DATABASE_URL` 시크릿 주입 추가
- Vercel 토큰 기반 GitHub Actions 웹 배포 워크플로 추가 (선택)
- Cloudflare에 `app` A 레코드 추가 (DNS only)
- Cloud Run URL 생성 후 Vercel `NEXT_PUBLIC_API_BASE_URL` 설정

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

## 7. API 배포 (GitHub Actions → Cloud Run)
1. GitHub 저장소 변수 5개 — 2026-12-03 등록 완료
2. Secret Manager의 `YES24_API_KEY` 값 입력 (값이 없으면 워크플로가 연결을 생략하고 /v1/books 는 503)
3. Actions > **Deploy API** > Run workflow (첫 배포 = 공개 승인)
4. 이후 `main` 푸시마다 자동 배포하려면 변수 `DEPLOY_API_ON_PUSH=true` 추가

### 추천 프록시 설정 (`bookok-api` 연동)
- 환경변수 `RECOMMEND_API_URL`(예: `https://<bookok-api 주소>`, HTTPS 필수)과 시크릿 `RECOMMEND_API_SECRET`이 모두 있어야 `/v1/recommend*`가 동작한다. 하나라도 없으면 503("추천 기능이 아직 설정되지 않았습니다").
- **`deploy-api.yml`은 아직 두 값을 연결하지 않는다.** `bookok-api` 배포 위치가 정해지면 `YES24_API_KEY`처럼 값이 있을 때만 `--set-secrets RECOMMEND_API_SECRET=...`과 `--set-env-vars RECOMMEND_API_URL=...`을 붙이도록 추가한다.
