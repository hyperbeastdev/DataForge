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
- `Repository validation` is required from GitHub Actions (integration ID `15368`), with an up-to-date branch. This was enabled only after the [first real tooling PR run succeeded](https://github.com/hyperbeastdev/DataForge/actions/runs/42081850209). Workflow code and this document do not themselves configure repository settings; the active ruleset was updated through GitHub's API and verified separately.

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

## GitHub Actions validation

`.github/workflows/validate.yml` runs on every PR targeting `develop`, `staging`, or `main`, and every push to those branches, without path filters that could leave a required check pending. The single stable job/check name is **`Repository validation`** in workflow `Validate`. All steps must succeed. It uses a five-minute timeout, superseded-run cancellation, read-only contents permission, no application secrets, and checkout with credential persistence disabled. Official checkout/setup-node Actions are pinned to verified release commit SHAs, Node is pinned to 22.22.3, and dependency caching/install is disabled. It does not deploy or connect services.

The dependency-free runner is `scripts/validate.mjs`:

| Check | Scope |
| --- | --- |
| `syntax` | Every Git-tracked `.js`, `.mjs`, and `.cjs` file, including tooling. Node parses without executing application modules. |
| `assets` | Static `src`/`href`/`poster` HTML attributes, CSS `url()`/quoted `@import`, static ES module imports/re-exports, and literal dynamic imports beneath `main/`. Resolve relative and site-root paths, query/fragment suffixes, and percent encoding; targets must be files tracked by Git inside `main/`. External/scheme/data URLs and hash routes are ignored. |
| `whitespace` | Git whitespace errors on changed lines over the entire PR merge-base-to-head range; pushes use before-to-after, with an empty-tree baseline for new branches. Full checkout history makes range selection reproducible. Local invocation compares the working/index state with the merge base of `origin/develop` and HEAD. |
| `prohibited` | All currently tracked paths: environment/credential/key files, OS metadata, local tooling/deployment directories, logs, and local databases. It never scans or uploads untracked local secrets. Historical checkpoint contents are retained. |

Stage intended new tooling files before local validation because the runner uses `git ls-files`. Then run from the repository root:

```sh
node scripts/validate.mjs syntax
node scripts/validate.mjs assets
node scripts/validate.mjs whitespace
node scripts/validate.mjs prohibited
node --test scripts/validate.test.mjs
```

Five validator regression tests exercise positive and negative cases: syntax failure without module execution; prohibited names/case/nesting; HTML/CSS/module references; missing/untracked/escaping/malformed paths; and whitespace introduced before the latest PR commit plus push/new-branch ranges. Fixture repositories/data are temporary and synthetic. These are tests of the tooling, not the application.

The asset scanner intentionally handles the site's current static conventions rather than implementing a complete HTML/CSS/JavaScript parser. Computed/runtime URLs, generated markup, `srcset`, inline JavaScript syntax, route fragments, external availability, and browser behavior need separate checks. Prohibited filenames are not content secret scanning: keep staged-diff review and Gitleaks history scanning. CI changes themselves require review because a PR can modify its validator.

The exact observed check name is bound to GitHub Actions' integration ID in the existing release ruleset, with up-to-date branches required. PR requirements, no bypass actors, no deletion/force pushes, and the solo-owner approval policy remain intact. If a promotion PR is behind its target, use a normal merge of target history into an isolated task/reconciliation branch, PR that through `develop`, and rerun checks; never develop directly on release branches, force-push, or bypass the rule. Keep persistent branch ancestry, even if synchronization merge commits make their tips differ. The initial tooling PR merges the existing `main` history into its task branch before promotion so both release targets are ancestors of the source.

Still needed: application regression tests for the audit's persistence/validation defects, browser create → edit → save → fill → reload smoke coverage, and manual responsive, keyboard, screen-reader, theme, and failure-state QA. Repository validation is not a production-readiness certificate.

## Future deployment boundaries

- Vercel production must use `main`; preview deployments should cover PRs and explicitly enabled development branches, including `develop` and `staging`. Confirm preview eligibility/branch settings when connecting Vercel. Do not route preview builds to production services or credentials.
- Supabase remains unimplemented and conditional on faculty approval. Use isolated development/staging and production projects/environments, with distinct credentials and data. Prefer separate development and staging projects when staging must remain stable during active work.
- Commit reviewed migrations and policies, not credentials. Apply/rehearse changes against non-production data, back up, review rollback implications, and promote deliberately. Never test destructive schema changes against production data. Use synthetic or appropriately sanitized test records.
- Keep service secrets in environment-specific platform secret stores. Browser-public identifiers are not authorization controls; backend policies remain necessary. Configure scoped credentials only when those services are separately authorized.

No Vercel or Supabase connection, environment provisioning, deployment, or application functionality change is part of this setup.

## Design foundation validation addition

The existing Repository validation job also runs `node --test tests/design-system.test.mjs`: contrast budgets, temporary draft/preview contracts and static component-reference assets. The merged eight Foundation Reliability tests remain in that job. Browser-tool checks in `design/system/verify-browser.js` are separate manual/tool-assisted verification; CI does not run them or certify visual correctness. See `design/system/README.md` for evidence and limits. No check-name or branch-protection change is needed.
