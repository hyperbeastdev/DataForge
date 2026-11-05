# GitHub and branch workflow

Established 5 November 2026. Repository: [hyperbeastdev/DataForge](https://github.com/hyperbeastdev/DataForge), private, personal account. `origin` uses `https://github.com/hyperbeastdev/DataForge.git`; credentials stay in the local credential helper, not the remote URL or repository.

## Branches and promotion

| Branch | Purpose | Change policy |
| --- | --- | --- |
| `main` | Production release line; default branch | Promote from `staging` through a PR. No direct development. The inherited prototype baseline is not certified production-ready; no production deployment is connected. |
| `develop` | Integration of ongoing work | Start isolated task branches here and merge them through PRs. Keep the integration branch usable. |
| `staging` | Release-candidate validation | Promote from `develop` through a PR; verify before promoting to `main`. No direct development. |
| `feature/<task>` | One bounded feature or engineering task | Branch from `develop`, PR back to `develop`, delete after merge. |
| `fix/<task>` | One bounded bug fix | Same path through integration and release-candidate validation. |
| `design/<task>` | One bounded UI/UX task | Same path; include relevant visual/state evidence. |

**Normal flow:** task branch → PR → `develop` → PR → `staging` → PR → `main`.

All three persistent branches were initially created from the existing audited baseline `e25ae31`. The original commit `1be9974` and its recovery tag remain unchanged. Repository-setup changes are made on `feature/repository-workflow` and follow the same PR promotion route. Merely naming the prototype baseline `main` does not make its missing v2 functionality production-ready.

Merge commits are enabled; squash/rebase merges are disabled. Merge commits preserve ancestry across repeated promotions. Branch tips can differ because of promotion merge commits even when their file trees match. Do not reset or force-push persistent branches to make their hashes identical. For a later task, fetch and branch from current `develop`; preserve the PR ancestry when promoting it. If a release-line-only merge/conflict resolution must be carried back, use a documented reconciliation PR rather than rewriting shared history.

Automatic head-branch deletion is disabled so merging `develop` into `staging` or `staging` into `main` cannot remove a persistent branch. Delete only completed temporary branches, explicitly. Urgent fixes use `fix/*` and expedited reviews through the same route; document any separately authorized exception and reconcile it across branches.

```sh
git fetch origin --prune
git switch develop
git pull --ff-only
git switch -c fix/short-description
# Make and validate the authorized change; inspect the diff before staging.
git add <specific-files>
git diff --cached
git commit -m "fix: describe the resulting behavior"
git push -u origin fix/short-description
gh pr create --base develop --head fix/short-description
```

For a promotion, create a PR with base `staging`, head `develop`; after release-candidate verification create a PR with base `main`, head `staging`. Review the actual diff and validation notes before merging. A PR is not permission to deploy or change a backend. If branch heads show no file changes, no promotion is needed solely to equalize merge-commit hashes.

## Enforced GitHub rules

The active repository ruleset [Protect release branches](https://github.com/hyperbeastdev/DataForge/rules/26635862) targets `main` and `staging`:

- Pull requests required; merge commits only.
- Force pushes and branch deletion blocked.
- Review conversations must be resolved; stale approvals dismissed.
- No bypass actors; the authenticated owner cannot bypass the ruleset.
- Zero required approvals, deliberately practical for a solo owner who cannot approve their own PR. This enforces the PR route, not independent peer review. Add one required independent approval when another maintainer is available.
- No required status checks until real checks exist. There is no fabricated CI requirement.

`develop` follows the documented PR policy but has no server-enforced protection in this initial setup. Rules do not restrict the source branch of a PR: the owner must verify `develop` → `staging` and `staging` → `main` when reviewing promotions. Add real promotion-source validation later if stronger enforcement is desired. Recovery tags are retained; never move them. A separate tag ruleset is not configured.

## Pre-push review and preservation

Before initial publication: Git status, both commits, all refs/tags, tracked paths, object integrity, and every historical blob were inspected. Gitleaks scanned both commits (~449 KB) with redacted output and reported no leaks. A supplemental pattern scan covered all 27 original unique blobs and extracted XML/relationships from both DOCX archives; no candidate credentials were found. Word metadata contained a generic product-team creator and no external relationships. Standard Git author attribution and blueprint/history files are intentionally preserved. This is evidence of the scan's coverage, not a guarantee that no sensitive material can exist.

`main/.DS_Store` was inappropriate OS metadata already captured in the recovery history. It is untracked in the current tree while its local copy and original Git objects remain intact. No history rewrite was justified by the scans; the safe recovery checkpoint is preserved. `.gitignore` prevents new environment, key, tooling, and runtime files from being accidentally added, but cannot protect a secret pasted into an otherwise normal source file. Review staged diffs and rerun a scanner before pushes.

Useful checks:

```sh
git status --short
git diff --cached --check
gitleaks git --redact --no-banner --log-opts='--all' .
```

Never commit environment files, service-role keys, API credentials, database passwords, challenge secrets, response exports, real respondent datasets, or private deployment configuration. Ordinary DOCX archives need extracted-content inspection as well as text/Git scanning. If a real secret is discovered, stop publication, revoke/rotate it, and plan targeted history remediation; deleting the latest copy alone is insufficient. Do not rewrite checkpoints casually.

## Recommended first GitHub Actions validation

**Recommendation only: no workflow is installed, no Actions run is claimed, and no automated test suite exists.** Add a small `validate` workflow in a separate authorized tooling PR, without introducing frontend dependencies:

1. Trigger on PRs targeting `develop`, `staging`, or `main`, and pushes to those branches. Use read-only `contents` permission, no secrets, and cancel superseded runs for the same ref. Do not use `pull_request_target` to execute PR code with elevated credentials.
2. Use a supported pinned Node release. The existing modules can be syntax-checked without executing them using `node --experimental-default-type=module --check <file>`; apply it to every tracked `main/js/*.js`. This command was verified locally with Node 22.22.3 during setup. Pin third-party Actions to reviewed full commit SHAs when implementing the workflow.
3. Check tracked local HTML/CSS/JS asset references with a small dependency-free script. Ignore external URLs, anchors, and embedded data; validate actual local paths. Run `git diff --check` over the PR change range and reject tracked environment/key/OS files. These are validation checks, not behavioral tests.
4. Add a real browser smoke flow later: create → edit → save → fill → reload with isolated storage. Then add regression tests for the audit's persistence acknowledgement and validation defects. Never fabricate successful tests for these currently known bugs.
5. Once the validation job has actually run successfully, add its exact observed check name to the release-branch ruleset and require the PR branch to be up to date. Retain manual responsive/accessibility review; static validation cannot establish product correctness or release readiness.

## Future deployment boundaries

- Vercel production must use `main`; preview deployments should cover PRs and explicitly enabled development branches, including `develop` and `staging`. Confirm preview eligibility/branch settings when connecting Vercel. Do not route preview builds to production services or credentials.
- Supabase remains unimplemented and conditional on faculty approval. Use isolated development/staging and production projects/environments, with distinct credentials and data. Prefer separate development and staging projects when staging must remain stable during active work.
- Commit reviewed migrations and policies, not credentials. Apply/rehearse changes against non-production data, back up, review rollback implications, and promote deliberately. Never test destructive schema changes against production data. Use synthetic or appropriately sanitized test records.
- Keep service secrets in environment-specific platform secret stores. Browser-public identifiers are not authorization controls; backend policies remain necessary. Configure scoped credentials only when those services are separately authorized.

No Vercel or Supabase connection, environment provisioning, deployment, or application functionality change is part of this setup.
