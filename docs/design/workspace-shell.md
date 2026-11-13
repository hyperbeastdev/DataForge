# Unified workspace shell and theme — handoff

6 November 2026 · `design/workspace-shell` · review before merge.

PR #13 verified merged into develop at `a3b301c243b4fd27e8e9c50c5079679bc326cc2d`; develop was fast-forwarded before branching. The canonical Blueprint is unchanged. HTML/CSS/vanilla JavaScript remain the runtime; no dependency, backend or migration was introduced. [system.md](system.md) remains authoritative.

## Audit and decisions

Before this milestone the legacy dashboard/settings header/sidebar, isolated Forms header and builder identity region competed as owner navigation systems. Builder, Forms and runner each owned an independent in-memory theme. The existing settings object already has `theme`, previously defaulted to light through the legacy getter, and also holds recordsPerPage/autoSaveDelayMs/installedVersion or other caller data. Shared create/confirmation overlays used div dialogs while Forms/preview used native dialogs. The old global search changed state but did not implement a dashboard search; Forms search remains functional and unchanged.

There is now one administrator header on owner routes: wordmark/Forms return link, explicit current location, native Workspace menu, active-page link and theme selector. Dashboard, Forms and Settings remain available; Builder appears contextually while editing the committed form ID, avoiding a fabricated generic builder destination. Placeholder destinations remain labelled as placeholders. Keyboard/phone menu uses native disclosure, Tab and Escape with focus restoration. Accepted route changes clear stale toasts and close the menu. Cancelled builder navigation leaves route, draft and current indication intact. Existing navigation controller remains authoritative; no URL is committed before its guard accepts.

The respondent has no administrator header/sidebar/menu. Its own masthead and theme selector remain, connected to the same theme contract. Returning to the owner workspace uses that choice. No authentication/authorization boundary is claimed by hiding navigation.

Dashboard content, layout, counts, actions and historical copy are preserved. A semantic alias bridge applies Tidal typography/colours to legacy controls/surfaces across the owner layout. The hardcoded white welcome gradient was replaced with the semantic surface because it made dark text contrast fail. No dashboard content redesign or new Responses/Insights capability is included. Some historical dashboard copy still overstates unimplemented capabilities; it remains a separately scoped content issue.

## Theme contract

`theme.js` owns one `system | light | dark` preference and its resolved appearance. Explicit legacy light/dark values remain respected. Missing/unknown preference follows System without writing anything on load. The legacy DEFAULT_SETTINGS theme fallback is now System too, so state/backup defaults agree; explicit stored Light/Dark values are unchanged. System observes prefers-color-scheme live; explicit values override it. All opted-in roots, overlays, toasts and dynamically rendered respondent controls synchronize through this controller. Owner screens expose one selector; old page-owned theme state is removed.

Persistence uses only the existing `dataforge_settings.theme`. Read the raw object safely, merge only this field and preserve unknown/nested values. Do not use a fallback getter to construct a replacement object after a failed read. Malformed settings are retained and not overwritten. Blocked/quota writes return failure; the chosen appearance remains active in memory, with persistent visible session-only guidance and a Retry saving theme action without changing the current choice. Successful writes are politely announced without adding vertical chrome. Preference is browser/profile/origin-local, not synchronized to an account. Other settings fields are not reset or default-filled.

Cross-tab settings events update appearance after a successful read; unreadable events preserve the current session appearance and explain the failure. Confirmed Settings reset reloads the actual remaining preference (System when removed); failed/partial reset retains existing reset feedback. Settings availability badge reflects a live availability probe, not a guarantee that every subsequent write will succeed. Concurrent settings read/modify/write across tabs remains non-transactional.

## Dialogs and focus

Existing shared create and confirmation IDs/content/actions remain, now inside native dialog/showModal/close. They use common Tidal mappings, native inert background, Escape, explicit safe initial focus and opener restoration. Accepted hash navigation closes stale shared dialogs without executing their pending destructive actions. Native Forms/preview dialogs retain their own behavior with the same theme. A shared Tab-boundary handler covers shared dialogs and defers to existing handlers when they already preventDefault. Builder preview still closes before its unsaved-navigation guard can appear above it. No new confirmation/approval flows were added.

Route entry focuses the destination heading (or builder title); selection within the builder does not invoke route focus. The editable builder title retains its native Tab order; only heading elements receive programmatic-only tabindex. A cancelled transition does not rerender the working form. Theme changes only update appearance/selectors/status, not forms, records, field IDs, validation or routing. Theme switches are immediate to avoid intermediate unreadable colours; existing short feedback transitions respect reduced motion. No decorative navigation animation was added.

## Changed boundaries

- `theme.js`: checked preference read/write, shared in-memory choice, media/storage observation, synchronized controls/roots.
- `workspace-shell.js`: administrator visibility/current page, native navigation menu, route toast lifecycle, shared native-dialog Tab boundary.
- `workspace.css`: shared semantic aliases, header/menu and dialog styles. Existing Tidal primitives remain the source of token values.
- `app.js`, `dashboard.js`, `app.html`: shared header/native dialog lifecycle and destination focus. Dashboard create logic and storage acknowledgement are preserved.
- `builder-view.js`, `forms-list.js`, `form-runner.js`: delegate appearance to the shared controller; keep editing/submission/lifecycle logic intact.
- `tests/theme.test.mjs` and existing CI job: five new preference regressions. Historical reliability tests remain.

No localStorage forms/records format or schema/validation/navigation implementation was changed. The only shared storage-module change is the absent-theme default; no persisted data is rewritten. Shared legacy transient-read fallback risks outside the checked Forms/theme boundaries remain separate reliability work, not silently fixed by this PR.

## Evidence

[Real screenshots](../../design/workspace-shell/index.html) · [shell workflow report](../../design/workspace-shell/evidence/workflow.json) · [preserved workflows](../../design/workspace-shell/evidence/regressions.json).

Chromium isolated workflow passes 39 assertions: preference preservation/reload, native dark dialogs, safe guard focus/cancellation, current-page/theme synchronization across four owner routes, failed writes/session warning, corrupted settings preservation, live System/explicit choices, navigation-free respondent with a real saved answer, cancel/reset and blocked initial storage. It measures 56 combinations (four routes × both themes × seven viewport sizes from 320 to 1920, including 844×390 short landscape), with no document overflow. Screenshots cover desktop/phone across Dashboard, Forms, Builder and Settings in both themes.

Preserved workflow harnesses additionally pass builder 62, runner 62 and Forms 66 assertions. Only removed page-selector IDs and superseded legacy-shell appearance assertions adapt to the new shared selector/header; data/validation/save/retry/guard assertions remain. Historical scripts/captures are untouched. `verify-regressions.js` records these adaptations explicitly and suppresses historical screenshot writes.

Local checks: four repository validators and 40 Node tests (35 preserved + five theme tests). Theme tests cover absent/legacy preferences, preserving unknown settings, malformed/blocked/quota storage, unsupported choices and media resolution. Actual Repository validation Actions must pass on the submitted PR head. Browser checks are tool-assisted, not CI browser jobs. Run the existing commands in git-workflow.md plus `node --experimental-default-type=module --test tests/theme.test.mjs`. Serve the repository root on localhost:8765 to run the two browser harnesses; no installs are needed.

## Focused critique and remaining issues

Explicit `$dataforge-impeccable` review retained the restrained brand, contextual builder and isolated respondent shell. Verified corrections: competing owner headers and theme state; dark-mode white gradient; route cleanup removing shared theme classes; native top-layer guard/focus consistency; notifications obscuring another screen after navigation; CSS overriding the hidden respondent-header attribute. The resulting shell was reviewed in both themes and narrow/wide layouts. No new decorative cards, gradients or motion were introduced.

DataForge manual Impeccable adaptation; single-context review; upstream detector and independent sub-agent assessments not run.

Physical device keyboards/touch, Safari/Firefox, screen readers, speech input and native 200%/400% browser zoom remain manual checks. Existing responsive/contrast/reduced-motion regressions are partial evidence, not WCAG certification. Dashboard historical capability copy and dense legacy content are not redesigned here. Legacy sidebar DOM remains hidden for existing controller compatibility; a later authorized cleanup may remove its unused hooks. Cross-tab storage races, partial reset and underlying localStorage capacity/privacy limits remain. There is no cloud persistence or account preference.

Stop for owner review of this unmerged PR. No release promotion, deployment or next-screen implementation is authorized by this handoff.


13 November refinement (PR #16): the owner requested the earlier sun/moon control on the landing preview's actual app. Shared mastheads now use `createThemeControl`, with a 220ms icon rotation/crossfade, accessible action text, and a single visible button in each masthead. Workspace Settings → Appearance includes “Follow device theme”. The preference/storage contract above is unchanged. Historical browser harnesses now select themes through these buttons and assert focus on the actual toggle. The workspace workflow was rerun: 39 assertions and all 56 geometry cases passed.
