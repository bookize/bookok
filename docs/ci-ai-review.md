# CI와 AI 자동 리뷰

PR을 올리면 AI가 변경을 읽고 리뷰 스레드를 남기고, 스레드를 모두 해결하면 자동으로 병합된다. bookok-api(`bookize/bookok-api`)의 `ci.yml`과 같은 절차이고, 리뷰 게시·검증 스크립트(`.github/scripts/`)는 그 저장소와 같은 파일이다. 한쪽을 고치면 다른 쪽도 맞춘다.

## 흐름

```
PR 열기 → static-check(gitleaks) ┐
          check(웹·공용 패키지)    ├→ ai-review → auto-merge(자동 병합 켜기) → 스레드 모두 해결 → squash 병합
          mobile-check(타입·린트) ┘
```

- **ai-review**: Claude(`claude-opus-5-5`)가 PR 전체 diff를 읽고(서브에이전트 2개가 동시에 탐색) 지적 후보를 낸다. 이어서 **독립 교차 검증**이 오탐(이미 있던 문제, 린트·타입이 잡는 것, 가정적 우려, 취향)을 걸러 내고 확신도 80 이상인 것만 남긴다. 남은 지적은 `bookize[bot]` 이름의 **리뷰 스레드**로, PR 전체 요약은 코멘트 하나로 올라온다. 새 커밋을 푸시하면 이전 리뷰 이후 바뀐 부분만 다시 본다.
- **병합 조건**: 필수 검사(`static-check`, `check`, `mobile-check`, `ai-review`) 통과 + 모든 리뷰 스레드 해결. 승인(approve)은 요구하지 않는다.
- **막는 방법**: PR을 draft로 두거나 `no-automerge` 라벨을 단다. fork PR과 draft는 AI 리뷰를 하지 않는다.
- **쌓은 PR**(base가 `main`이 아님)은 자동 병합하지 않는다. 아래 단계가 병합되어 base를 `main`으로 바꾼 뒤에는 새 커밋을 푸시하거나 `no-automerge` 라벨을 달았다 떼면 CI가 다시 돌고 자동 병합이 켜진다(base 변경만으로는 CI가 돌지 않는다).
- **`.github/workflows`를 바꾸는 PR**은 Claude 앱이 main과 다른 워크플로로는 토큰을 발급하지 않아 AI 리뷰가 실패한다. 관리자가 확인한 뒤 ruleset 우회로 병합한다.

## 지적을 받으면

1. 동의하면 고쳐서 푸시하고, 스레드의 **Resolve conversation**을 누른다.
2. 동의하지 않으면 이유를 답글로 남기고 Resolve한다(다음 리뷰에서 같은 지적은 다시 올라오지 않는다).
3. 해결하지 않은 스레드가 하나라도 있으면 병합되지 않는다.

## 관리자가 한 번 해 둘 것

### 1. Secret
| 이름 | 위치 | 상태 |
|---|---|---|
| `APP_ID`, `APP_PRIVATE_KEY` | 조직 secret(`bookize`), bookize 앱 | 조직에서 상속됨. 앱이 **이 저장소에 설치**되어 있어야 한다(조직 Settings → GitHub Apps → bookize → Repository access) |
| `CLAUDE_CODE_OAUTH_TOKEN` | **저장소 secret** | 없다. `claude setup-token`으로 발급해 등록: `gh secret set CLAUDE_CODE_OAUTH_TOKEN -R bookize/bookok` |

Claude GitHub App(https://github.com/apps/claude)도 이 저장소에 설치되어 있어야 `claude-code-action`이 OIDC로 토큰을 받는다.

### 2. 저장소 설정
Settings → General → Pull Requests: **Allow auto-merge** 켜기, **Allow squash merging**만 두기(merge commit·rebase 끄기), **Automatically delete head branches** 켜기.

```bash
gh api repos/bookize/bookok --method PATCH \
  -F allow_auto_merge=true -F allow_squash_merge=true \
  -F allow_merge_commit=false -F allow_rebase_merge=false -F delete_branch_on_merge=true
```

### 3. main ruleset (위 1·2와 첫 AI 리뷰 성공을 확인한 뒤에 만든다)
필수 검사가 아직 한 번도 성공하지 않은 상태에서 만들면 모든 PR이 병합되지 않는다.

```bash
gh api repos/bookize/bookok/rulesets --method POST --input - <<'JSON'
{
  "name": "main 보호",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "bypass_actors": [ { "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "always" } ],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": true,
        "allowed_merge_methods": ["squash"] } },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [
          { "context": "static-check" }, { "context": "check" },
          { "context": "mobile-check" }, { "context": "ai-review" } ] } }
  ]
}
JSON
```

관리자(저장소 Admin 역할)는 ruleset을 우회해 직접 병합할 수 있다(워크플로 변경 PR 등).

## 비용과 한계
- PR이 열리거나 커밋이 푸시될 때마다 Claude를 호출한다(리뷰 실행 1회에 서브에이전트 2개, 이어서 교차 검증 1회). 라벨만 바뀐 경우는 이미 리뷰한 커밋이면 건너뛴다.
- AI 지적은 후보일 뿐이다. 오탐은 이유를 남기고 Resolve하면 된다.
- PR 본문·코드·주석 안의 지시문은 데이터로만 취급하도록 프롬프트에 못 박아 두었지만, 공개 저장소이므로 비밀값과 개인정보는 PR에 적지 않는다.
