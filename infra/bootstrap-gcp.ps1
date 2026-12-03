# Bootstrap a Bookok GCP project (APIs, Artifact Registry, service accounts,
# empty Secret Manager entries, GitHub Actions Workload Identity Federation).
#
# Safe to re-run: every step checks whether the resource already exists.
# Does NOT create Cloud SQL (billed) and never creates service account key files.
#
# Usage (PowerShell):
#   ./infra/bootstrap-gcp.ps1 -ProjectId bookok-491905
#   ./infra/bootstrap-gcp.ps1 -ProjectId <prod-id> -GcloudPath "C:\path\to\gcloud.cmd"
#
# NOTE: keep this file ASCII-only. Windows PowerShell 5.1 reads BOM-less files as ANSI.

param(
    [Parameter(Mandatory = $true)][string]$ProjectId,
    [string]$Region = "asia-northeast3",
    [string]$GithubRepo = "bookok-e/bookok-app",
    [string]$GcloudPath = "gcloud"
)

$ErrorActionPreference = "Continue"

# Run gcloud, never throw; return exit code and combined output.
function G {
    $out = & $GcloudPath @args 2>&1 | Out-String
    [pscustomobject]@{ Code = $LASTEXITCODE; Out = $out.Trim() }
}

function Step($msg) { Write-Host "`n== $msg" -ForegroundColor Cyan }
function Ok($msg)   { Write-Host "   ok: $msg" -ForegroundColor Green }
function Skip($msg) { Write-Host "   exists: $msg" -ForegroundColor DarkGray }
function Fail($msg, $r) { Write-Host "   FAILED: $msg`n$($r.Out)" -ForegroundColor Red; exit 1 }

# Create when `describe` fails. $describe/$create are argument arrays.
function Ensure($label, [string[]]$describe, [string[]]$create) {
    $d = G @describe
    if ($d.Code -eq 0) { Skip $label; return }
    $c = G @create
    if ($c.Code -ne 0) { Fail $label $c }
    Ok $label
}

# IAM bindings are retried: a just-created service account can take a few seconds to propagate.
function Bind([string[]]$cmd, $label) {
    for ($i = 1; $i -le 6; $i++) {
        $r = G @cmd
        if ($r.Code -eq 0) { Ok $label; return }
        Start-Sleep -Seconds 5
    }
    Fail $label $r
}

$num = (G projects describe $ProjectId "--format=value(projectNumber)")
if ($num.Code -ne 0) { Fail "project $ProjectId not found / no access" $num }
$ProjectNumber = $num.Out
Write-Host "Project $ProjectId (number $ProjectNumber), region $Region"

# ---- A. APIs (free) ----
Step "Enable APIs"
$apis = @(
    "run.googleapis.com", "sqladmin.googleapis.com", "secretmanager.googleapis.com",
    "artifactregistry.googleapis.com", "iam.googleapis.com", "iamcredentials.googleapis.com",
    "sts.googleapis.com", "cloudresourcemanager.googleapis.com", "identitytoolkit.googleapis.com"
)
$r = G services enable @apis "--project=$ProjectId"
if ($r.Code -ne 0) { Fail "enable APIs" $r }
Ok ($apis -join ", ")

# ---- B1. Artifact Registry ----
Step "Artifact Registry repository 'bookok'"
Ensure "bookok (docker, $Region)" `
    @("artifacts", "repositories", "describe", "bookok", "--location=$Region", "--project=$ProjectId") `
    @("artifacts", "repositories", "create", "bookok", "--repository-format=docker", "--location=$Region", "--description=Bookok container images", "--project=$ProjectId")

# ---- B2. Service accounts ----
Step "Service accounts"
$apiSa = "api-gateway@$ProjectId.iam.gserviceaccount.com"
$depSa = "deployer@$ProjectId.iam.gserviceaccount.com"
Ensure "api-gateway (Cloud Run runtime)" `
    @("iam", "service-accounts", "describe", $apiSa, "--project=$ProjectId") `
    @("iam", "service-accounts", "create", "api-gateway", "--display-name=Bookok API gateway (runtime)", "--project=$ProjectId")
Ensure "deployer (GitHub Actions)" `
    @("iam", "service-accounts", "describe", $depSa, "--project=$ProjectId") `
    @("iam", "service-accounts", "create", "deployer", "--display-name=Bookok deployer (GitHub Actions)", "--project=$ProjectId")

# ---- B3. Secret Manager: empty secrets, values are entered by the owner in the console ----
Step "Secret Manager (empty entries, in $Region only)"
$secrets = @("DATABASE_URL", "OPENAI_API_KEY", "YES24_API_KEY", "LIBRARY_API_KEY")
foreach ($s in $secrets) {
    Ensure $s `
        @("secrets", "describe", $s, "--project=$ProjectId") `
        @("secrets", "create", $s, "--replication-policy=user-managed", "--locations=$Region", "--project=$ProjectId")
}

# ---- B4. IAM (least privilege) ----
Step "IAM bindings"
Bind @("projects", "add-iam-policy-binding", $ProjectId, "--member=serviceAccount:$apiSa", "--role=roles/cloudsql.client", "--condition=None", "--quiet") "api-gateway: Cloud SQL Client"
foreach ($s in $secrets) {
    Bind @("secrets", "add-iam-policy-binding", $s, "--member=serviceAccount:$apiSa", "--role=roles/secretmanager.secretAccessor", "--project=$ProjectId", "--quiet") "api-gateway: read secret $s"
}
Bind @("projects", "add-iam-policy-binding", $ProjectId, "--member=serviceAccount:$depSa", "--role=roles/run.admin", "--condition=None", "--quiet") "deployer: Cloud Run Admin"
Bind @("artifacts", "repositories", "add-iam-policy-binding", "bookok", "--location=$Region", "--member=serviceAccount:$depSa", "--role=roles/artifactregistry.writer", "--project=$ProjectId", "--quiet") "deployer: push images (repo bookok only)"
Bind @("iam", "service-accounts", "add-iam-policy-binding", $apiSa, "--member=serviceAccount:$depSa", "--role=roles/iam.serviceAccountUser", "--project=$ProjectId", "--quiet") "deployer: may run services as api-gateway"

# ---- B5. Workload Identity Federation for GitHub Actions (no key files) ----
Step "Workload Identity Federation (GitHub -> deployer)"
Ensure "pool 'github'" `
    @("iam", "workload-identity-pools", "describe", "github", "--location=global", "--project=$ProjectId") `
    @("iam", "workload-identity-pools", "create", "github", "--location=global", "--display-name=GitHub Actions", "--project=$ProjectId")
Ensure "provider 'github' (only $GithubRepo may authenticate)" `
    @("iam", "workload-identity-pools", "providers", "describe", "github", "--workload-identity-pool=github", "--location=global", "--project=$ProjectId") `
    @("iam", "workload-identity-pools", "providers", "create-oidc", "github", "--workload-identity-pool=github", "--location=global",
      "--issuer-uri=https://token.actions.githubusercontent.com",
      "--attribute-mapping=google.subject=assertion.sub,attribute.repository=assertion.repository",
      "--attribute-condition=assertion.repository=='$GithubRepo'", "--project=$ProjectId")
$principal = "principalSet://iam.googleapis.com/projects/$ProjectNumber/locations/global/workloadIdentityPools/github/attribute.repository/$GithubRepo"
Bind @("iam", "service-accounts", "add-iam-policy-binding", $depSa, "--member=$principal", "--role=roles/iam.workloadIdentityUser", "--project=$ProjectId", "--quiet") "repo $GithubRepo may impersonate deployer"

# ---- Summary: values to register as GitHub repository variables ----
Step "Done. Register these as GitHub repository VARIABLES (not secrets; they are not sensitive)"
Write-Host "   GCP_PROJECT_ID                 = $ProjectId"
Write-Host "   GCP_REGION                     = $Region"
Write-Host "   GCP_WIF_PROVIDER               = projects/$ProjectNumber/locations/global/workloadIdentityPools/github/providers/github"
Write-Host "   GCP_DEPLOYER_SERVICE_ACCOUNT   = $depSa"
Write-Host "   GCP_RUNTIME_SERVICE_ACCOUNT    = $apiSa"
Write-Host "`nNext: put secret VALUES in Secret Manager yourself (console) - never paste them in chat or commit them."
