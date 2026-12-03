# infra — Google Cloud 구성

> 상태: **`bookok-491905`(개발용) 기본 구성 완료** (2026-12-03). 운영용(`bookok-prod`)은 출시 2~3주 전에 같은 스크립트로 만든다.

## 0. 스크립트로 한 번에
```powershell
./infra/bootstrap-gcp.ps1 -ProjectId <프로젝트 ID>   # 여러 번 실행해도 안전, Cloud SQL은 만들지 않음
```
API 활성화, Artifact Registry, 서비스 계정, **빈** Secret Manager 항목, GitHub Actions 연결(WIF)을 만든다.
출력되는 값은 GitHub **Repository variables**(비밀 아님)로 등록한다: `GCP_PROJECT_ID`, `GCP_REGION`, `GCP_WIF_PROVIDER`, `GCP_DEPLOYER_SERVICE_ACCOUNT`, `GCP_RUNTIME_SERVICE_ACCOUNT`.

## 1. 프로젝트
| 프로젝트 ID | 용도 |
| :--- | :--- |
| `bookok-491905` (이름 `bookok`) | 개발·QA — 구성 완료 |
| `bookok-prod` | 운영 |

리전은 모두 `asia-northeast3`(서울).

## 2. 체크리스트 (프로젝트마다)
- [ ] 결제 계정 연결 + 예산 알림 (월 3만 / 5만 / 10만 원)
- [x] API 활성화: `run`, `sqladmin`, `secretmanager`, `artifactregistry`, `iamcredentials`, `cloudscheduler`, `identitytoolkit`
- [ ] Firebase 프로젝트 연결 → iOS(`com.bookok.reader`)·Android·Web 앱 등록, Auth 공급자 Google·Apple 활성
- [ ] Cloud SQL for PostgreSQL 16, Enterprise, 가장 작은 인스턴스 `bookok-db`
  - prod: 자동 백업 7일 + PITR / dev: 야간 중지 스케줄
  - DB `bookok`, `apps/api/migrations/*.sql` 적용, 로그인 사용자에게 `GRANT bookok_api`
- [x] Artifact Registry 저장소 `bookok` (Docker)
- [x] Secret Manager 항목 생성(서울 리전만): `DATABASE_URL`, `OPENAI_API_KEY`, `YES24_API_KEY`, `LIBRARY_API_KEY` — **값은 소유자가 콘솔에서 직접 입력** (아직 비어 있음)
- [x] 서비스 계정
  - `api-gateway@` : Cloud SQL Client, 위 시크릿 Accessor
  - `deployer@` : Cloud Run Admin, Artifact Registry Writer, `api-gateway@`에 대한 Service Account User
- [x] GitHub Actions용 Workload Identity Federation (풀 `github`, 공급자 조건 `assertion.repository == 'bookok-e/bookok-app'`) → `deployer@`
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
