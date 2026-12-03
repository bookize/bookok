# infra — Google Cloud 구성

> 상태: **GCP 계정 수령 대기.** 계정·결제 계정을 받으면 아래 순서로 구성하고 Terraform으로 옮긴다.

## 1. 프로젝트
| 프로젝트 ID | 용도 |
| :--- | :--- |
| `bookok-dev` | 개발·QA |
| `bookok-prod` | 운영 |

리전은 모두 `asia-northeast3`(서울).

## 2. 체크리스트 (프로젝트마다)
- [ ] 결제 계정 연결 + 예산 알림 (월 3만 / 5만 / 10만 원)
- [ ] API 활성화: `run`, `sqladmin`, `secretmanager`, `artifactregistry`, `iamcredentials`, `cloudscheduler`, `identitytoolkit`
- [ ] Firebase 프로젝트 연결 → iOS(`com.bookok.reader`)·Android·Web 앱 등록, Auth 공급자 Google·Apple 활성
- [ ] Cloud SQL for PostgreSQL 16, Enterprise, 가장 작은 인스턴스 `bookok-db`
  - prod: 자동 백업 7일 + PITR / dev: 야간 중지 스케줄
  - DB `bookok`, `apps/api/migrations/*.sql` 적용, 로그인 사용자에게 `GRANT bookok_api`
- [ ] Artifact Registry 저장소 `bookok` (Docker)
- [ ] Secret Manager: `DATABASE_URL`, `OPENAI_API_KEY`, `YES24_API_KEY`, `LIBRARY_API_KEY`
- [ ] 서비스 계정
  - `api-gateway@` : Cloud SQL Client, 위 시크릿 Accessor
  - `deployer@` : Cloud Run Admin, Artifact Registry Writer, `api-gateway@`에 대한 Service Account User
- [ ] GitHub Actions용 Workload Identity Federation (풀 `github`, 공급자 조건 `assertion.repository == 'bookok-e/bookok-app'`) → `deployer@`
- [ ] Cloud Run 서비스 `api` (Cloud SQL 연결, min-instances 0)

## 3. 하지 않는 것
- 서비스 계정 **키 파일(JSON) 발급 금지.** 배포는 WIF, 런타임은 Cloud Run 서비스 계정을 쓴다.
- `*.tfstate`, `*.tfvars`는 커밋하지 않는다 (`.gitignore` 처리됨). Terraform state는 GCS 버킷에 둔다.

## 4. 도메인 구조
| 주소 | 대상 |
| :--- | :--- |
| `bookok.kr`, `www.bookok.kr` | 북콕 키즈 (Vercel, **변경 금지** — 설치된 키즈 앱이 `www.bookok.kr`을 서버 주소로 사용) |
| `app.bookok.kr` | 북콕 웹 (Vercel 새 프로젝트, Root Directory `apps/web`) |
| `api.bookok.kr` | 북콕 API (선택. 기본은 Cloud Run `run.app` 주소) |

DNS는 Cloudflare. 새 레코드만 추가하고 기존 `@`, `www`는 건드리지 않는다. 쿠키는 `Domain=.bookok.kr`로 설정하지 않는다.

## 5. API 배포 (GitHub Actions → Cloud Run)
1. GitHub 저장소 변수(Settings > Secrets and variables > Actions > Variables) 등록: `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_WIF_PROVIDER`, `GCP_DEPLOYER_SERVICE_ACCOUNT`, `GCP_RUNTIME_SERVICE_ACCOUNT` (값은 `bootstrap-gcp.ps1` 출력)
2. Secret Manager의 `YES24_API_KEY` 값 입력
3. Actions > **Deploy API** > Run workflow (첫 배포 = 공개 승인)
4. 이후 `main` 푸시마다 자동 배포하려면 변수 `DEPLOY_API_ON_PUSH=true` 추가
