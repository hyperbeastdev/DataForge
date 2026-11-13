# DataForge design system — Tidal Index, foundation 1

**Authoritative visual specification.** The owner approved Tidal Index Refinement 02 as DataForge's visual foundation. Individual components still require production validation. Blueprint v2 controls product requirements; this specification controls visual and interaction contracts within those requirements. It does not authorize new features or screen integration.

Reference: PR #8, commit `71ba0a8e5b230f07298df18fa7ec9bd64c62ee38`. It is a visual reference only: no prototype source was copied into this component foundation. Earlier `system-proposal.md` on that unmerged PR is historical proposal material; this file is the single maintained specification. Do not import its entire branch to adopt this system. PR #7 is merged into develop at `30e347a6f9abefe4dfa847d5ec32b271b8a7b4d8`; its reliability contracts/tests remain binding.

## Identity and primitives

Calm ocean ink, restrained structural teal, a clear question index and efficient record reading. Precision comes from hierarchy, spacing, labels and honest states. No decorative gradients, glass, glowing effects, random animations, nested-card grids or invented metrics. Fieldbook remains a contrasting reference, not a second system. The exploratory logo has not received trademark or final production approval.

Executable values live in `main/css/tidal/tokens.css`; reusable opt-in classes in `main/css/tidal/components.css`; specimen-only layout stays in `design/system/showcase.css`. Each requires a `.df-system` ancestor. The component preview, builder, local runner and Forms routes now opt in. `main/app.html` loads the assets, but only the opted-in builder/runner/Forms sections and their own overlays receive their tokens; other application screens retain their existing styles. Prefix `df-` prevents accidental collisions; there are no global body/reset rules in the reusable files. `showcase.css` is never a production import.

| Role | Light | Dark |
| --- | --- | --- |
| Canvas / surface / subtle | #F1F5F4 / #FFFFFF / #E8EEEC | #102126 / #172C31 / #20393E |
| Text / secondary | #152F35 / #53686B | #E6EEEB / #ADBFBB |
| Divider / control boundary | #CBD6D2 / #728883 | #3B5356 / #829C9B |
| Action / hover / on action | #096B6B / #075656 / #FFFFFF | #8BD5C5 / #B0E5D9 / #102C2D |
| Selection / focus | #E0EFEA / #005EAB | #24433F / #8EBEFA |
| Danger / surface | #A4352C / #FFF0ED | #FFA99C / #3E2625 |
| Success / surface | #23653D / #E7F3EB | #A0D7B2 / #203C30 |
| Warning / surface | #744B0B / #FFF3D6 | #F0CF8C / #3C3423 |
| Information / surface | #245C8A / #EBF3FC | #A4CCEF / #20374C |

Theme mappings are intentional, not color inversion. Use status text alongside color; a success style never implies a write happened. Dividers are decorative, control boundaries and focus have stronger contrast. Tests enforce ≥4.5:1 for listed text/action/status pairs and ≥3:1 essential boundary/focus pairs. Disabled controls remain legible despite their contrast exemption; they must explain unavailable capabilities nearby.

Typography: installed Avenir Next → Segoe UI → Arial → sans-serif; no external font dependency. Native controls/body 1rem, secondary .8125rem, titles 1.5–2rem fluid. Line height 1.5; label weight 600. Mono only for short references; numbers in tables should be tabular when aligned. Use rem, natural wrapping and 45–70ch prose measures. A later font decision requires licence, language coverage and cross-platform metric review. Never truncate a necessary instruction or hide an error in a tooltip.

Space: .25/.5/.75/1/1.5/2/3/4rem. Radius: .25rem controls, .5rem panels. Borders 1px, selection edge 3px. Target minimum 2.75rem (44px at default root size), including icon controls. Editable fields and native selects use a 2px inset bottom rule in the action teal and an 8% action-tinted surface on focus, without changing geometry. Focused invalid fields keep their danger border and teal bottom rule. Forced colors uses an inset Highlight outline because browser high-contrast modes suppress shadows. Other interactive controls use a 3px opaque outline with 3px offset; inside scrollable table regions, use a negative 3px offset to keep the full ring inside the focused control. Filled primary buttons use the on-action color for this inset ring so it contrasts with their fill. Verify it is unclipped and visible against adjacent surfaces. Overlay shadow only for real overlays; base panels use borders. Layers: sticky 10, menu 20, dialog 30. Motion: 120ms state feedback, 180ms panel transition, ease-out; reduced motion sets these durations to zero. No shimmer, bounce or latency-concealing success animation.

## Components and states

The owner-supplied vector kit is preserved in `main/media/brand/`. Shared branding uses the supplied `05-teal-black-lockup.svg` on light surfaces and `06-white-lockup.svg` on dark surfaces. Do not recolor, retrace or replace its outlined lettering with live text. Both images share one grid cell with explicit intrinsic dimensions, preventing layout shifts when themes change. Give the enclosing mark one accessible DataForge name and decorative image children. The nearest themed surface controls the variant, including independently themed component references. `main/css/brand.css` provides the shared layout and supports the device theme before JavaScript initializes.

The favicon and 180px touch icon compose the supplied white symbol from `03-app-icon.svg` over a Tidal teal rounded square. The original export contains only the white symbol on transparency. All seven source SVGs retain their original bytes. Logo integration is on `design/brand-assets`, with PR #17's pending field-focus corrections as its dependency. Chromium verification covers six viewport sizes, both themes, explicit and device preferences, keyboard navigation, initial rendering without JavaScript, decoded assets and unchanged form/record bytes. Evidence and the reproducible browser harness are in `design/brand-assets/`. Safari/Firefox and physical-device home-screen installation still need checking.

The [isolated reference](../../design/system/index.html) covers all eight existing field types and additional UI primitives. It uses semantic native HTML; no framework, backend or application data is involved.

| Component | Contract |
| --- | --- |
| Button | Primary, secondary, quiet, danger and named icon variants; hover/focus/pressed/disabled/busy. Prefer one primary action per task region. Busy actions retain geometry and accessible name. Never signal success before persistence acknowledgement. |
| Input/textarea/select | Visible label; associated help/error; required state; editable/read-only/disabled/invalid. Preserve values after failures. Native controls and 16px default input text. Blank labels invalidate a question. Existing production validator remains authoritative. Error styling keeps the 1px border geometry and adds an inset danger ring, including on hover. |
| Radio/checkbox/rating | Native group semantics, full clickable label, visible selected state, keyboard control. Showcase rating uses numeric radios; production must preserve existing rating keyboard/validation behavior when integrating. |
| Selection/outline | One committed selected field identity, text plus edge/surface state, keyboard reachable; no hover-only tools. Avoid live rerenders that lose caret or text selection. |
| Table | Proper caption and headers, independent scroll region, meaningful column identities and readable cells. More below. |
| Alert/status | Persistent inline errors and recovery; toast only supplementary. Text explains success/failure scope. Use role=status for polite updates; urgent failures can be announced once. No repeated announcements during every keystroke. |
| Empty/loading/failure | Empty means successful read with zero results. Failed read, corrupt schema, permission denied and closed form have different messages. Loading has a clear label/aria-busy and optional static skeleton. No invented request or successful backend state. |
| Modal | Native dialog/showModal in the reference, labelled and described; focus starts at safe action, Escape cancels, focus returns to opener. Scroll within short viewports; background is inert while modal. Destructive copy names the object and effect; do not promise undo without recovery. |
| Disclosure/navigation | Native details/summary for optional context; links for navigation, buttons for actions. If tabs are introduced later, implement the full tab keyboard pattern; plain panel buttons may use aria-pressed. |
| Icons | Consistent 20px grid, 1.5px stroke, currentColor. Named icon buttons with 44px target. Reuse reviewed SVGs; package dependencies require separate review. |

## Production behavior contracts

These are integration requirements, not claims that the showcase implements full screens.

**Selected question:** keep field ID, draft and selected ID in the controller, not DOM labels. Selecting in outline/canvas updates both plus inspector atomically. On selection, bring the question into view only if obscured, with nearest-edge scrolling; avoid unnecessary jumping. If an explicit edit command is used, focus the relevant control. Selection alone must not unexpectedly steal typing focus. After deletion, select the nearest surviving question and restore useful focus; empty draft has no inspector selection. Reorder by keyboard/touch buttons remains available. Preserve draft/selection/scroll across mobile panel changes and accepted route transitions; PR #7's guard commits route identity only after consent.

**Editing versus preview:** draft commands and respondent answers are separate state. Preview is labelled and pauses schema mutation; shows real native answer controls using the draft's schema and shared validators, without persistence. Returning preserves labels/options/order/selection. Clearly state whether temporary preview answers survive; foundation reference clears them on exit. Invalid draft blocks preview and focuses the first invalid configuration; do not discard it. Preview is not publication, public collection or save. Cloud receipts remain future work.

**Adaptive respondent:** title/context appears once; desktop may place context beside a constrained 35–42rem form when both fit. At narrow widths, question content flows in one column with modest gutters. Optional event details may collapse; required privacy/consent information must remain visible near the relevant action, never hidden merely to reduce chrome. Long labels/help/errors wrap; values survive validation, storage and eventual network failure. No enforced one-question-per-screen presentation. Short landscape uses page scrolling, not fixed panels obscuring fields. No owner navigation appears in a future real public shell.

**Variable-column responses:** stable field IDs/version metadata define columns; labels are presentation only. User-controlled column visibility/order and server pagination are future features, not implied by this reference. A dataset with 3, 8 or 20 columns must not widen the page: constrain the table region and allow horizontal scrolling; preserve headers and all values. Cells wrap within a useful measure, long unbroken text wraps, blank/zero/false/null need distinct formatters. Narrow screen can provide a later record-summary/list and detail mode; never silently drop columns or flatten the semantic table to unlabeled cards. Sticky identity columns require overlap/focus testing before implementation. Export scope must explicitly distinguish all/filtered/selected records; no export control until implemented and authorized.

## Responsive/accessibility standards

Target WCAG 2.2 AA, with 44px project touch targets (AA pointer minimum is 24px with exceptions). Test light/dark at 320, 390, 768 portrait, 1024 landscape, 1280/1440 laptop and 1920 desktop, plus 844×390 short landscape. The showcase is a specimen grid, not an alternative builder layout: production builder remains single panel on phone/tablet portrait, adaptive two regions on tablet landscape and full contextual regions when space permits.

Test keyboard Tab/Shift+Tab, native radio arrows, dialog Escape/return focus, invalid input focus, visible focus, 200% text enlargement and 400% reflow at 320 CSS px equivalent. Tables may scroll as two-dimensional content, but surrounding labels/control rows must reflow. Forced colors should retain visible controls and selected state. Respect system color preference initially; explicit user preference wins. Showcase theme is in memory/optional URL only. Future app preference must preserve existing settings and handle blocked writes honestly, with no new storage keys/migration in this milestone.

Automated contrast/geometry/DOM checks are partial evidence; they do not replace assistive-technology, physical-device or user task validation. Record engine, viewport, theme, state and what was actually tested. Do not auto-accept screenshot changes. Never call browser zoom simulated through CSS alone a real zoom pass.

## Governance and integration handoff

Only this file defines the maintained design system. Token values live in CSS; changing them requires updating this table and contrast evidence together. Record design decisions in the existing audit. Review skills are subordinate: [selected workflow](skills.md). Any exception needs task-specific rationale, not a competing specification.

Before integrating each screen, branch from current develop, document scope, keep old/new screenshots with synthetic data and rerun all reliability tests. Sequence:

1. Component approval and accessibility gaps; no screen integration at this checkpoint.
2. Bounded theme/control adoption in the existing component reference (`main/_preview.html`) only after approval; alias legacy tokens rather than replacing all styles at once.
3. Builder: preserve dirty guard, explicit save, safe IDs/validation, selected-question focus and phone panels. Reuse pure rules, not prototype DOM code.
4. Local runner: shared validation, retained answers/failure feedback, accessible errors, then responsive context. Keep “saved locally” truth.
5. Forms list, dashboard, settings: preserve CRUD/search/sort/duplicate/delete/backup; adopt tokens one screen per PR. No invented publication/auth/analytics.
6. Real response workspace only with separately authorized data-access/backend/portability implementation. Table components alone do not establish those capabilities.
7. Landing copy/identity after shipped workflows justify claims.

UI receives view models and emits intents; controllers own route/draft/selection; storage stays behind its current contract until a separately authorized adapter extraction. No Supabase calls, migrations, framework or frontend dependency is introduced here. Keep localStorage keys/IDs/raw schema/record shapes and PR #7 tests intact. This milestone stops before applying the system across production screens.

Stage 1 preview adoption and its evidence are recorded in [the integration handoff](preview-stage1.md). `main/css/tidal/preview.css` is a preview-only semantic alias bridge, not a global migration stylesheet.

The [academic Tidal builder integration](builder-integration.md) preserves the local schema/storage contracts and shared validation. Theme is in-memory, selection uses stable field IDs, and native preview operates on a detached snapshot with no persistence. Faculty constraints forbid backend/runtime-framework integration for the current academic submission.

The [local respondent integration](runner-integration.md) applies the same tokens and native control/error contracts to `#fill`, with content-adaptive composition, memory-only theme and acknowledged local submissions. Preview remains a separate detached draft renderer.

The [Forms workspace integration](forms-workspace.md) uses ruled form rows, full wrapping names, local record metadata, native action disclosures and scoped native create/rename/delete dialogs. Checked reads distinguish true emptiness from unreadable data; mutations acknowledge storage and partial deletion failures explicitly.

The [unified workspace shell](workspace-shell.md) replaces independent page theme state with one checked browser-local preference in the existing settings object. Owner routes share navigation/current-page/focus; respondent routes remain navigation-free. Legacy owner content receives semantic aliases without a content redesign. Earlier memory-only per-page theme notes describe prior milestones and are superseded by this integration contract.

The [browser-local response management workspace](response-management.md) implements the variable-column table and narrow record list against existing local submissions. It keeps historical question metadata separate from current form definitions and uses the unified theme and navigation.


The landing refinement in PR #16 extends the shared theme control to landing, administrator and respondent mastheads. System remains the no-preference default. A named 44px sun/moon button selects the opposite resolved appearance; Workspace Settings → Appearance restores automatic behavior with “Follow device theme”. The SVG crossfade/rotation is 220ms, skipped for reduced motion and cancelled on preference changes. Theme palette changes are immediate. The existing checked `dataforge_settings.theme` persistence and truthful session-only failure/retry contract remain authoritative; no new storage key is introduced. See [the launch handoff](flagship-launch.md#revision-03--intermediate-dropdown-and-shared-theme-control).

The dashboard puts the five most recently edited forms first. A whole-row link opens the named form in the builder. Browser-local counts use a ruled definition list beside the forms on desktop and below them on narrow screens. Unreadable storage shows an explicit retry state and dashes for unavailable counts. The create dialog sizes to its contents and scrolls on short viewports.

## Academic dashboard and insights integration — 13 November 2026

The approved academic release extends existing tokens/components to Templates, Insights and the fuller dashboard. `main/css/tidal/release.css` scopes their composition. Ruled sections, a single summary strip and dated charts provide density without nested-card decoration. Source controls distinguish fictional assets from local additions. Native chart buttons expose exact values on hover/focus/tap, use one tab stop with arrow/Home/End movement, and provide explicit date/form exploration actions. A stable readout and native data table avoid hover-only information. Focus uses the action token, short feedback respects reduced motion, and no chart/component dependency or second design specification is introduced. The owner requested stronger interactivity; shadcn was considered but not installed because this release remains vanilla JavaScript.
