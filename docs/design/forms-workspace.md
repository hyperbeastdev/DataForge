# Tidal Forms workspace — implementation handoff

6 November 2026 · `design/forms-workspace` · owner review before merge.

PR #12 was verified merged into develop at `8d13b78d70dc9c4af8adc94b6bb7204dbe64f573`. Develop was fast-forwarded before this fresh branch was created. The authoritative specification remains [system.md](system.md); PR #8 is reference only. PR #7 reliability and the integrated builder/runner are retained. No canonical Blueprint, backend, framework, dependency, storage-key or schema migration is included.

## Interface and behavior

Forms are presented as a ruled list with fully wrapping names/descriptions, question count, actual local record count and created/updated dates. Search remains case-insensitive over name/description; all five existing sorts and all three activity filters remain. The filter/sort function is unchanged. There are no invented publication, synchronization or sharing states. Invalid saved configurations say Needs review and cannot be filled, edited or duplicated from this surface; underlying data is retained for explicit recovery/deletion.

Edit and Fill locally remain direct actions. Secondary actions use native details/summary disclosures with native buttons, normal Tab navigation and Escape-to-close/return-focus. They deliberately do not claim ARIA menu/menuitem semantics requiring a different keyboard model. Expanded actions flow below the row instead of clipping into viewport edges. Response navigation still opens the existing placeholder and is labelled accordingly; no response management feature is implied. The workspace menu exposes every previous destination, including Dashboard and Settings; no destination screen is redesigned.

The scoped full-width workspace shares Tidal typography, boundaries, focus and theme tokens with builder/runner. Light/dark/System preference is in memory only and independent of the other screens. On phones, header navigation is compact, search spans the width, sort/activity sit in two columns, and each form's actions follow its content. Tables are not compressed onto mobile. Long text remains readable, with 44px controls and normal document scrolling. Reduced-motion token behavior is preserved, with no decorative row/menu animation.

Forms-specific native create/rename/delete dialogs replace the old Forms-only rename overlay. Dashboard's shared create flow and the global confirmation dialog are unchanged. Native dialogs make the background inert, are named/described, wrap keyboard focus, close with Escape and restore a meaningful row action. Destructive confirmation starts at Keep form and names the target and number of local records. Following successful deletion focus moves to a surviving row or Create; a partial failure changes the safe action to Close and review recovery.

Create and duplicate reset search/filter/sort so their result is visible, with explicit status copy. Rename preserves active filters; if the renamed form no longer matches, focus falls back to Create. Search resets restore search focus. Subscription rerenders preserve focused row identity when available. Success feedback clears on a subsequent search/filter action; errors remain persistent. Empty, no-results and failed-read states are different. Storage is synchronous, so there is no invented remote loading animation.

## Architecture and data protection

`forms-list.js` retains the existing pure filter/sort function and public action entry points, then handles view state, native DOM rendering, selection of action targets, focus and dialog lifecycle. It uses text/value properties for user strings. Form IDs remain the source of identity; titles never become IDs. `forms.css` scopes aliases and legacy row overrides to the Forms section; only `body.forms-active` changes the outer shell. `app.js` adds route lifecycle/heading focus only. Other screen CSS/implementations are unchanged.

`forms-workspace-data.js` is a small synchronous boundary around the existing schema/storage APIs. Checked reads parse the existing forms array and records map and distinguish ready/invalid/unavailable without rewriting data. Unsafe/duplicate form IDs, malformed form entries or invalid record-map shapes block management mutations instead of displaying false zeros. A valid individual form with invalid field configuration is retained and labelled for review. There is no automatic repair or migration.

Create, rename and duplicate write complete collections derived from that validated snapshot through `storage.saveForms`. This matters: a new regression demonstrated that a transient failure of the legacy availability probe could make `getForms()` return an empty fallback, followed by a succeeding write that lost other definitions. Writing the checked collection avoids that path for this workspace. Shared legacy helpers remain unchanged; their other consumers require a separate reliability review, not an implied fix in this PR.

Duplication uses the existing `duplicateSchema`: fresh form/field IDs, preserved field configuration and no copied records. Unexpected ID collisions are rejected. Rename preserves ID, fields, creation timestamp and all records. Mutation success requires the existing acknowledged write; failures retain dialog input or persistent inline guidance. No new data key or record representation is introduced.

Deletion mirrors the existing two-key sequence using checked data: write remaining definitions, then write the records map with only the target removed. If record cleanup fails, attempt to restore the previous definitions. Read back and verify the outcome. If rollback or verification fails, claim no success, show an explicit recovery warning and block further mutations in this Forms module for the session. Records that could not be removed remain intact. This is not a multi-key transaction: rollback can fail and the form definition can be absent while records remain. The UI makes that outcome visible rather than silently claiming completion. Settings can export remaining data; review an existing backup before attempting repairs. There is no built-in restore, undo or automatic recovery feature.

For a viva: the view owns search/theme/dialog state, the pure filter decides which forms to show, the checked snapshot provides trustworthy data for management, and the existing storage helpers acknowledge persistence. Separate failures from zero results. Copy a schema without copying responses. Confirm deletion before attempting writes, and report incomplete outcomes honestly.

## Changed files

| Files | Purpose |
| --- | --- |
| `main/js/forms-list.js` | Existing filter/sort plus ruled list, action disclosures, native dialogs, focus and status |
| `main/js/forms-workspace-data.js` | Checked reads, acknowledged lifecycle mutations and partial-delete detection |
| `main/css/tidal/forms.css` | Scoped Tidal styles, responsive rows/controls and native-dialog integration |
| `main/app.html`, `main/js/app.js` | Forms-only markup, dialogs and route opt-in; unused Forms rename overlay removed |
| `tests/forms-workspace.test.mjs` | Nine data/view regression tests |
| `tests/preview-integration.test.mjs`, `.github/workflows/validate.yml` | Forms opt-in and inclusion in the existing Repository validation job |
| `design/forms-workspace/` | Before/after captures, executable browser harnesses and measured reports |
| README, audit, system note, this handoff | Bounded implementation record |

## Verification evidence

[Before/after gallery](../../design/forms-workspace/index.html) · [light workflow](../../design/forms-workspace/evidence/workflow-light.json) · [dark workflow](../../design/forms-workspace/evidence/workflow-dark.json) · [builder/runner regression](../../design/forms-workspace/evidence/regressions.json).

The actual isolated Chromium lifecycle runs create → builder edit/save → runner submit → rename → duplicate → search/filter/every sort → cancel/delete → reopen. Records in those contexts come from actual runner submissions; none are pre-seeded or exposed as real product activity. Many-form fixtures are form definitions only. No owner browser profile/storage is used.

Both light/dark workflows pass 66 assertions each. They include failed create/name retention, invalid/failed rename, failed duplicate, fresh copy IDs/no records, exact original record-byte preservation, linked navigation, native keyboard disclosure, modal wrap/Escape/safe focus, cleanup failure/rollback, successful record-bearing deletion preserving another form, partial rollback failure/recovery block, 31 forms, empty/no-results and malformed/blocked reads. No unexpected page errors occurred.

Both themes pass at 320×740, 390×844, 844×390, 768×1024, 1024×768, 1280×800, 1440×1000 and 1920×1080 with no measured document overflow. Long names at 200% root-text size reflow; forced-colors is emulated. Sampled rendered text meets 4.5:1. Dashboard shell font, colour, background, margin and display restore after leaving Forms. These are partial measurements, not accessibility certification.

The existing builder and runner harnesses additionally pass 62 assertions each. `verify-regressions.js` reuses their source via the local static server. Only the old expectation of a legacy Forms destination is replaced with the newly authorized Tidal Forms destination; behavioral, focus, contrast and geometry checks remain. Historical images/scripts are untouched and screenshot writes are suppressed. The harness refuses to adapt if its expected source marker changes.

Local/CI command set (stage new files first for tracked-file validators):

```sh
node scripts/validate.mjs syntax
node scripts/validate.mjs assets
node scripts/validate.mjs whitespace
node scripts/validate.mjs prohibited
node --test scripts/validate.test.mjs
node --experimental-default-type=module --test tests/foundation.test.mjs tests/builder-integration.test.mjs tests/runner-integration.test.mjs tests/forms-workspace.test.mjs
node --test tests/design-system.test.mjs tests/preview-integration.test.mjs
```

The suite totals 35 Node tests: 5 validator, 8 preserved reliability, 2 builder, 5 runner, 9 Forms, 4 design and 2 preview integration. Forms tests cover mutation preservation, blocked writes/retry, malformed storage, rollback and partial rollback, target-only record deletion, missing/invalid names, pure filtering/sorting and transient availability failure. Real GitHub Actions must be checked on the PR before merge. Browser runs are tool-assisted evidence, not CI browser jobs.

Serve the repository root with `python3 -m http.server 8765 --bind 127.0.0.1 --directory .`. The browser tool executes `design/forms-workspace/verify-browser.js` (optional second argument `dark`) and `verify-regressions.js`. Open `main/app.html` or the evidence gallery. No install or backend is needed.

## Focused critique

Explicit `$dataforge-impeccable` review first judged hierarchy and task clarity from actual captures. Preserve readable ruled rows, honest local metadata, full names and direct editing/fill actions. Substantiated corrections reduced repeated context and excessive phone chrome, arranged filters side-by-side, removed the old dropdown fade, kept expanded actions in flow, and changed partial-failure dismissal so it does not falsely promise to keep a removed definition. Theme/contrast, keyboard focus, long text and failure checks followed.

DataForge manual Impeccable adaptation; single-context review; upstream detector and independent sub-agent assessments not run.

## Limits and next review

Physical touch/virtual keyboards, Safari/Firefox, screen readers, speech input and native browser-menu 200%/400% zoom remain manual checks. Root-text enlargement and forced-colors emulation do not certify native zoom or assistive technology. Very large collections remain fully rendered, without pagination/virtualization; 31 definitions establish coverage, not a performance budget.

localStorage is browser/profile/origin-bound and non-transactional. Checked snapshots prevent fallback writes in these Forms actions but do not provide cross-tab concurrency control. Another tab can change data between reads/writes; other legacy callers retain existing fallback behavior. Partial deletion may require manual recovery; reload clears the session block and is not itself a repair. Invalid collection shapes are retained and blocked, not silently sanitized. The existing Settings backup cannot reconstruct data already lost; no restoration capability is claimed.

No dashboard/response/insight/landing redesign, schema migration, dependency, backend, release promotion or next-screen work is authorized by this handoff. Review the unmerged PR first.

## Owner-requested focused review

The [focused review record](forms-review.md) documents verified zero-question Fill behavior, scoped corrections to navigation/type/metadata/density/empty collections, updated comparison captures, 58 additional focused browser assertions and shared-shell recommendations deferred outside this PR. Zero-question forms remain editable through Add questions; Fill is disabled with associated visible guidance until at least one question is saved. Shared storage, runner and shell implementations are unchanged by this refinement.
