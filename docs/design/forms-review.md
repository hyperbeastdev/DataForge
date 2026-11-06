# Forms PR #13 — focused design review

6 November 2026 · review of PR #13 at `0e18a40`, refined on the same `design/forms-workspace` branch. Direction retained. This is a review record subordinate to [system.md](system.md), not another design specification.

The ruled list, ocean-teal palette, full wrapping form names, direct actions and local persistence language are worth preserving. No cards, gradients, decorative graphics, extra animations or new product features are needed. The remaining issues were task clarity, hierarchy and use of space.

| Priority / finding | Verified trigger and impact | Bounded correction |
| --- | --- | --- |
| Important: zero-question Fill is an avoidable dead end | Creating a form with no questions left Fill locally enabled. Clicking it opened the runner's No questions yet state. That runner correctly had no Submit control and made no storage changes; this was a usability issue, not a demonstrated submission/data-loss defect. | Forms now disables Fill for a valid zero-question definition, associates visible Add a question before filling guidance, and labels the edit action Add questions. Saving the first question enables Fill and restores Edit. Direct runner routing remains safely unchanged. |
| Important: navigation disclosure lacks an affordance/current location | Navigate looked like plain text and its destinations did not identify Forms as the current page. | Workspace menu gains a small functional chevron and a current Forms link with `aria-current=page`. Phone copy is Menu to fit 320px; its accessible name is consistently Workspace menu. Current-page activation closes the disclosure and restores focus. All earlier destinations remain. |
| Important: metadata competes poorly and repeats itself | Counts and both date labels shared small secondary type; fresh rows repeated Updated Just now / Created Just now. | Metadata increases from 13px to 14px at the default root size. Counts use the primary text token; dates remain secondary. Created shows an explicit calendar date, while Updated retains relative recency. Native time metadata retains the stored timestamp. Missing/invalid dates say Date unavailable rather than inventing a date. |
| Improvement: page title exceeds the approved scale | Desktop heading reached 40px despite the specification's 24–32px title scale. | Use the existing `--df-text-title` token. Form titles remain 18px/600, descriptions 14px secondary, metadata 14px, native inputs 16px. No font, palette or token value changes. |
| Improvement: desktop rows and very wide canvases dilute scanning | 24px top/bottom row padding, filler No description text and unrestricted wide content spread the list out. | Ready rows use 16px vertical padding; absent descriptions produce no filler paragraph. A centered 88rem content bound limits cross-screen scanning on large displays. Names/descriptions still wrap fully; no important metadata is truncated. Phone padding remains 20px and targets remain at least 44px. |
| Improvement: empty collections show irrelevant controls | Search/sort/activity and 0 of 0 consumed the first screen before the empty-state guidance. | Hide those existing controls only for a successfully read, genuinely empty collection. Keep creation reachable; restore controls when the first form is saved. No-results and storage-error states retain their distinct behavior. |

Desktop density is content-sensitive: empty definitions retain useful readiness guidance, so they need not become the shortest rows. A short ready row without a description measured 87.2px in the focused Chromium run. Long text still expands naturally. This is not a fixed-height list or a large-collection performance claim.

## Evidence

[Focused before/after gallery](../../design/forms-workspace/review.html) · [light focused report](../../design/forms-workspace/evidence/design-review-light.json) · [dark focused report](../../design/forms-workspace/evidence/design-review-dark.json). Before images are recovered unchanged from PR #13 commit `0e18a40`; after images show the actual revised local application. [The full integration gallery](../../design/forms-workspace/index.html) includes updated failure, empty and responsive captures.

Focused workflows pass 29 assertions per theme: empty controls/creation, keyboard/current-page navigation, retained destinations, zero-question disable/guidance, direct empty-runner fail-closed behavior, first-question save/re-enable, absent-description treatment, date fallbacks, 320–1920px bounds, visible phone navigation, unchanged raw storage during sorting/theme/layout, compact rows and 44px enabled targets. All test contexts are isolated; no responses are seeded or owner data accessed.

The preserved full Forms lifecycle additionally passes 66 assertions per theme, including quota failures/retry, record preservation/deletion, invalid reads, rollback/recovery, 31 definitions and dashboard shell restoration. Builder/runner regressions pass 62 assertions each. Full Node validation totals 35 tests, including the seven preserved Forms data regressions and two added view-policy/date regressions. All four repository validators are required and the actual Actions run must pass on the revised PR head. Browser evidence remains tool-assisted, not a CI browser job.

Physical devices/virtual keyboards, assistive technology, Safari/Firefox and native browser-menu zoom remain manual checks. Forced-colors and root-text enlargement in the existing suite are representative emulation, not certification. Reviewed screenshots and layout measurements do not establish user research or exhaustive accessibility conformance.

## Shared-shell findings — documented only

1. Forms uses the new scoped workspace menu; the dashboard/settings/placeholder routes still use the legacy owner shell. Consistent owner navigation and return paths need a separately authorized shell integration. Do not add an owner menu to the intentionally isolated respondent experience.
2. Forms, builder and runner theme selectors remain independent, memory-only controls. A single owner preference would affect shared settings, persistence failures and cross-route behavior. Review that contract in a separate task rather than writing preferences during this critique.
3. Legacy shared-create/confirmation overlays and Forms' native dialogs have different focus/lifecycle implementations. Standardizing those shared overlays requires dedicated regressions across dashboard, builder guards and settings; no shared dialog or global focus code was changed here.
4. The already documented transient-probe fallback risk in legacy storage callers outside Forms remains a separate reliability item. This design refinement changes neither the checked Forms mutation boundary nor any storage/record contract.

Do not treat these recommendations as authorization for shell, storage or another-screen work. The current branch/PR stays unmerged for owner review.

DataForge manual Impeccable adaptation; single-context review; upstream detector and independent sub-agent assessments not run. The [explicitly invoked adapter](../../.agents/skills/dataforge-impeccable/SKILL.md) supplies review procedure only; product direction remains the approved system.
