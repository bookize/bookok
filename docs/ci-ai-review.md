# CI와 AI 자동 리뷰 (CodeRabbit)

PR을 올리면 CodeRabbit이 변경을 읽고 리뷰 스레드를 남기고, 검사가 통과하고 스레드를 모두 해결하면 자동으로 병합된다. 직접 발급해 넣는 토큰이나 비밀값은 없다.

## 왜 CodeRabbit인가
| | 비용 | 비밀값 | 비고 |
|---|---|---|---|
| **CodeRabbit** | **공개 저장소는 무료**(오픈소스 프로젝트는 무제한 공개 저장소에서 유료 플랜 기능을 결제 없이 쓴다) | 없음(GitHub 앱 설치만) | 선택. 설정은 `.coderabbit.yaml` |
| GitHub Copilot 코드 리뷰 | 무료 플랜에는 코드 리뷰가 없고 저장소를 공개해도 같다 | 없음 | 유료 구독 필요 |
| Claude(`bookok-api`가 쓰는 방식) | 구독 토큰 필요 | `CLAUDE_CODE_OAUTH_TOKEN` | 더 정교(교차 검증)하지만 토큰을 직접 넣어야 한다 |

## 흐름

```
PR 열기(초안 아님) → static-check(gitleaks) ┐
                     check(웹·공용 패키지)    ├→ auto-merge(자동 병합 켜기) ┐
                     mobile-check(타입·린트) ┘                              ├→ 모두 충족하면 squash 병합
                     CodeRabbit 리뷰(GitHub 앱)  → 리뷰 스레드 모두 해결 ──────┘
```

- **CodeRabbit**: PR 요약(Walkthrough)과 인라인 리뷰 스레드를 한국어로 남긴다. 새 커밋을 푸시하면 바뀐 부분만 다시 본다. 이 저장소의 규칙(`AGENTS.md`)과 경로별 지침(`.coderabbit.yaml`)을 기준으로 삼는다. 초안(draft) PR은 리뷰하지 않고 "Ready for review"로 바꾸면 시작한다.
- **병합 조건**(ruleset): 필수 검사(`static-check`, `check`, `mobile-check`, `CodeRabbit`) 통과 + **모든 리뷰 스레드 해결**. 승인(approve)은 요구하지 않는다. 조건이 채워지면 GitHub가 squash로 병합한다.
- **막는 방법**: PR을 draft로 두거나 `no-automerge` 라벨을 단다. fork PR은 자동 병합하지 않는다. base가 `main`이 아닌 쌓은 PR도 자동 병합하지 않는다(base를 `main`으로 바꾼 뒤 새 커밋을 푸시하거나 `no-automerge` 라벨을 달았다 떼면 CI가 다시 돈다).

## 지적을 받으면
1. 동의하면 고쳐서 푸시하고 스레드의 **Resolve conversation**을 누른다.
2. 동의하지 않으면 이유를 답글로 남기고 Resolve한다. CodeRabbit과 대화하려면 댓글에서 `@coderabbitai`를 부른다.
3. 해결하지 않은 스레드가 하나라도 있으면 병합되지 않는다.

## 별이 10개 미만이면 리뷰를 수동으로 시작해야 할 수 있다
CodeRabbit 문서에 따르면 오픈소스 저장소 중 별이 10개 미만인 곳은 자동 리뷰가 시작되지 않을 수 있다. 이 저장소는 현재 별이 0개다. 리뷰가 시작되지 않으면 PR에 `@coderabbitai review`(전체 다시 보기는 `@coderabbitai full review`)를 댓글로 남기거나 CodeRabbit 상태 댓글의 **Trigger review**를 누른다. `CodeRabbit` 상태가 필수 검사라서, 시작하지 않으면 병합되지 않는다.

## 관리자가 한 번 해 둘 것

### 1. CodeRabbit 설치 (브라우저)
1. https://github.com/apps/coderabbitai 에서 **Install** → 조직 `bookize` 선택 → **Only select repositories**에서 `bookok` 선택(필요하면 다른 저장소도).
2. CodeRabbit 로그인 화면이 나오면 GitHub로 로그인하고 권한을 승인한다. 공개 저장소는 별도 결제 없이 오픈소스 무료 혜택이 적용된다.
3. 아무 PR(초안 아님)을 열어 Walkthrough 댓글과 `CodeRabbit` 상태가 생기는지 확인한다.

### 2. 저장소 설정
Settings → General → Pull Requests: **Allow auto-merge** 켜기, **Allow squash merging**만 두기(merge commit·rebase 끄기), **Automatically delete head branches** 켜기.

```bash
gh api repos/bookize/bookok --method PATCH \
  -F allow_auto_merge=true -F allow_squash_merge=true \
  -F allow_merge_commit=false -F allow_rebase_merge=false -F delete_branch_on_merge=true
```

### 3. main ruleset (위 1·2를 하고 PR에서 `CodeRabbit` 상태가 실제로 보이는 것을 확인한 뒤에 만든다)
필수 검사가 한 번도 생긴 적 없는 상태에서 만들면 모든 PR이 병합되지 않는다. 상태 이름은 PR의 Checks 목록에 보이는 그대로(`CodeRabbit`)여야 한다.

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
          { "context": "mobile-check" }, { "context": "CodeRabbit" } ] } }
  ]
}
JSON
```

관리자(저장소 Admin 역할)는 ruleset을 우회해 직접 병합할 수 있다.

## 알아 둘 것
- **외부 서비스로 코드가 전달된다.** 리뷰하려고 PR의 변경 내용과 본문이 CodeRabbit(과 그 AI 제공사)로 보내진다. 공개 저장소라 코드는 이미 공개지만, PR 본문·댓글에도 비밀값·회원 데이터·아직 고치지 않은 보안 문제를 적지 않는다.
- **지적은 후보일 뿐이다.** 오탐은 이유를 남기고 Resolve하면 된다. 잡음이 많으면 `.coderabbit.yaml`의 `profile`을 `quiet`로 낮추거나 `path_instructions`를 다듬는다.
- **무료 조건은 바뀔 수 있다.** 속도 제한과 오픈소스 혜택은 CodeRabbit 정책을 따른다(https://docs.coderabbit.ai/management/plans). 저장소가 다시 비공개가 되면 무료 혜택이 사라진다.
- 리뷰가 오류로 멈추면 `CodeRabbit` 상태가 실패로 표시되어 병합되지 않는다(`fail_commit_status`). 푸시나 `@coderabbitai review`로 다시 시작한다.
- `.coderabbit.yaml`을 고치면 공식 스키마(`https://coderabbit.ai/integrations/schema.v2.json`)로 검증한다. 편집기에서는 파일 첫 줄의 스키마 지시로 자동 검증된다.
