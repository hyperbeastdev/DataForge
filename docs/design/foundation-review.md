# DataForge design foundation — decision review

6 November 2026 · **Proposal for owner review, not an approved redesign specification.**

Start with the [visual review gallery](../../design/explorations/index.html), then the [system proposal](system-proposal.md). The gallery contains 24 full-page captures: two directions × three screens × two themes × desktop/phone, plus live, responsive studies. All response records and organiser details are fictional. No application code, storage format, backend, dependencies or canonical requirements changed.

## Recommendation and decision

Choose **A — Tidal Index** as the foundation for a frequent-use form and records tool. Its outline, clear selection, contextual settings and tabular response layout better support scanning and repeated editing. Choose **B — Fieldbook** if editorial warmth and a more document-like creation experience are the deliberate brand priority. B is not merely another palette: it moves global navigation above the work, edits questions inline, and reads responses through a ledger and reading pane.

Do not merge the two entire systems. A's density and B's expressive typography make different promises. A custom typeface and careful copy can give A more character without importing B's spatial model. The small geometric F mark in the studies is an original exploratory device, not an approved logo or trademark clearance.

Decide the direction and preferred editing model first. Font licensing, the proposed departure from three permanently visible builder regions, and production design implementation remain separate decisions. Faculty clarification remains pending: HTML5, CSS3 and vanilla JavaScript stay; no React, TypeScript, Tailwind, external backend or SDK is introduced.

## Evidence and branch boundary

- Canonical Word v2 was extracted and compared with its searchable derivative: exact paragraph-text match. Sections 7–9, 13A, 14 and 17–19 informed this review; its roadmap does not authorize implementation.
- Read README, repository audit, Git workflow, the actual M1–M7 source and PR #7's handoff/diff/tests. Astra's earlier architecture review exists in project conversation context, not as a separately discoverable repository document; no new document is attributed to Astra.
- This branch, `design/foundation-directions`, starts at fetched `origin/develop` (`db3e930`). PR [#7](https://github.com/hyperbeastdev/DataForge/pull/7) remains **open and unmerged**, head `67b857e`. Its real `Repository validation` result was successful. Its handoff is read from that ref because it is not present on develop.
- Preserve PR #7's acknowledgement propagation, safe field IDs, schema/answer rules, missing-form behavior, destination-before-commit navigation and eight regressions. This study neither cherry-picks nor repeats those fixes. Do not implement new screens from this branch's older application baseline before the reliability review is resolved.
- Current interface was inspected in isolated Chromium storage, including a synthetic form, desktop builder, mobile runner and landing page. Builder geometry was sampled at 320, 390, 768, 1024, 1280, 1440 and 1920 px. No normal browser profile or user data was touched.

## Critical audit

| Finding and evidence | Judgment | Next authorized change |
| --- | --- | --- |
| `main/css/tokens.css` already separates surfaces, text, spacing, typography, focus and motion. Shared components exist. | **Preserve.** There is a useful system underneath the visual inconsistency. | Map existing token names to an approved semantic palette incrementally; avoid global CSS replacement. |
| Builder saves explicitly, supports eight field types, duplicate/delete, keyboard move up/down, preview and dirty warnings. PR #7 strengthens the risky transitions. | **Preserve behavior.** Dragging is optional, not a substitute for keyboard/touch reorder. | Keep command handlers and regression coverage while replacing only view composition. A panel change must never discard or reload the draft. |
| Three bordered/shadowed builder panels contain additional bordered question boxes and small type badges (`pages.css:756`, `builder.js:209`). Global navigation, generic search and technical IDs compete with the form. | **Redesign hierarchy.** Too much chrome has equal emphasis. | Make the form title and selected question primary. Use divisions and spacing; reserve elevation for overlays. Move internal IDs to diagnostics or metadata disclosure. |
| Current builder already switches to one panel at ≤1024 px (`pages.css:1387`). | **Preserve the adaptation principle.** It is inaccurate to describe the current app as three squeezed mobile columns. | Distinguish tablet landscape from portrait; retain selection and scroll position between panels. Test task completion, not merely overflow. |
| Current styles are light-only indigo. Direct grayscale references, inline styles and fixed SVG colors bypass some semantic aliases. | **Mandatory system correction before dark-mode release.** Changing one accent will not implement dark mode. | Audit every rendered state against semantic roles; explicitly design dark surfaces, selection, inputs, native controls, focus and danger. |
| Tertiary text `#9CA3AF` on white is about **2.54:1**. Strong border `#D1D5DB` on white is **1.47:1**. The focus token is only 35% opaque indigo. | **Mandatory accessibility correction.** Helper/placeholder text should not use faint decorative colors. Not every divider requires control contrast, but essential control boundaries do. | Separate decorative lines from control borders. Use opaque focus indicators. Verify actual rendered composites and adjacent states. |
| At 390 px, sampled runner text inputs are 16 px / 42 px high, but a select is 13 px / 37.5 px. Builder field actions are 26 px boxes (`pages.css:991`). | **Improve consistency and touch comfort.** Small controls are not automatically WCAG failures; spacing matters. | Aim for 44 px targets, 16 px respondent input text, and consistent label/help sizes. Keep dense desktop controls only with adequate spacing. |
| `form-runner.js:403–435` adds error classes/text, without setting `aria-invalid` or associating that text through `aria-describedby`. It does focus the first invalid input. | **Mandatory accessible error contract.** Visual error feedback alone is incomplete. | Preserve focus-to-error behavior; add linked help/error IDs, an accessible summary and restrained live announcements in a separately authorized change. |
| Router has no deliberate route-heading focus strategy; code uses broad rendering/state refreshes. Body hides horizontal overflow. | **Improve focus and measurement.** Scroll-to-top is not focus management; hidden overflow can hide clipping. | Define focus destinations for routes, panels, dialogs and deletion. Measure bounding boxes, keyboard reachability and zoom as well as page width. |
| Responses, insights and template gallery remain placeholders. The runner is within the owner shell; global search wording suggests unavailable records/templates. | **Remove misleading affordances from a future production navigation.** Keep useful template schemas and local fill flow. | Expose only delivered destinations, or label preview-only surfaces explicitly. Separate the eventual public shell; do not claim authentication or publication exists. |
| Landing page contains generic hero/card composition and historic local-only claims; form/workspace terminology varies. | **Redesign later, after product identity.** Marketing must follow actual capabilities. | Prefer a concrete create → collect → inspect → export story with verified product views. Call a form a form, not a workspace. No speculative metrics or testimonials. |

Mandatory corrections above are findings, not edits made in this phase. The current landing and all working screens remain unchanged.

## Two visual directions

| Decision | A — Tidal Index | B — Fieldbook |
| --- | --- | --- |
| Character | Precise, quiet, systematic | Warm, literate, deliberate |
| Composition | Persistent narrow navigation; outline/canvas/settings; contained form surface | Horizontal navigation; open document plane; selected question expands inline |
| Typography | Humanist system sans; tabular numerals and small mono reference marks | Old-style system serif for titles and question voice; neutral sans for controls and records metadata |
| Light | Mist ground, white work surface, deep ocean ink and dark teal | Warm paper, near-black brown text, controlled rust |
| Dark | Blue-black ground, distinguishable lifted surfaces, pale green-teal action | Warm charcoal, cream text and muted copper; no simulated paper texture |
| Respondent | Context beside a bounded form on desktop; compact context disclosure on phone | Editorial introduction followed by a ruled questionnaire; quieter input boundaries |
| Responses | Scan/comparison table with adjacent detail; contained horizontal table scroll on phones | Readable record ledger and detail; vertical stack on phones |
| Distinctive details | Numbered question index, selection edge, aligned rules, restrained F mark | Typographic contrast, folio numbering, open edges, inline editing strip |
| Trade-off | More utilitarian; needs excellent type, copy and states to avoid a stock admin appearance | More scrolling; serif legibility/local font availability and high-volume scanning require testing |

These studies deliberately use no gradients, glass, glows, chart decoration, floating card grids or gratuitous motion. They test one realistic form rather than a dashboard full of invented metrics. Save buttons report that they are unconnected; submit/import/export are disabled. Authentication and analytics are absent.

The studies use installed font stacks, not downloaded font assets. A uses Avenir Next/Segoe UI fallbacks; B uses Iowan/Palatino/Georgia with Helvetica/Arial controls. Their cross-platform appearance will vary. Before production, compare licensed self-hosted candidates using actual long labels, numbers, Indian names and needed scripts. A possible serif direction is a conscious alternative to v2's sans-serif recommendation, requiring owner approval.

## Benchmarks: what to learn, what to resist

This is a pattern study, not a dated feature/pricing comparison or a claim of hands-on testing every competitor.

- **Google Forms:** keep add/type/options/required editing adjacent and predictable. Do not inherit its visual identity or assume its section/import feature scope. [Official editing guide](https://support.google.com/docs/answer/2839737?hl=en).
- **Microsoft Forms:** distinguish aggregate response review from individual records and spreadsheet access. DataForge should make export scope and historical meaning clearer, not compete on enterprise ecosystem breadth. [Official response guide](https://support.microsoft.com/en-us/forms/check-and-share-your-form-results).
- **Linear:** learn alignment, navigation hierarchy and the reduction of competing chrome. Do not copy its sidebar proportions, typography or product density wholesale. [Design team's account](https://linear.app/now/how-we-redesigned-the-linear-ui).
- **Stripe:** learn contextual detail and focused task views. Its component library is a reference for interaction, not a dependency for our vanilla frontend. [Official component/view documentation](https://docs.stripe.com/stripe-apps/components).

DataForge's differentiation should be **clear, trustworthy movement from questions to usable records**, with honest save states and dependable portability. “No AI” defines product scope; it is not, by itself, a sufficient reason to switch platforms. Test the proposition first with campus organisers/educators rather than designing equally for every audience in v2.

## Design skills: verified fit, not installed

Upstream documentation inspected 6 November 2026; compatibility is documented compatibility, not an installation/runtime certification. Pin/review a chosen revision before adoption. These are engineering aids, not AI functionality in DataForge.

| Skill / observed upstream revision | Fit and limitations | Recommended use |
| --- | --- | --- |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/b7d5353e0130feb8c5574ef1251f8a1db1873ccb), MIT | Documents Codex CLI, `.agents/skills` and Python stdlib search. Its default web stack is HTML + Tailwind; palette/font generation and persisted master/page overrides can conflict with our canonical authority. Plain CSS guidance is adaptable, not a verified dedicated vanilla preset. | Consult for narrowly scoped accessibility, typography and table-pattern research. Explicitly prohibit Tailwind/framework installs. Never auto-persist a competing product master or accept generated palettes without critique. |
| [Impeccable](https://github.com/pbakaus/impeccable/tree/ac0966de466b571d74a18bb2fa3e03a485e4c327), Apache-2.0 | Official Codex entry point uses `$impeccable`; guidance covers existing frontend interfaces. It expects PRODUCT/DESIGN context; current launcher may download a binary, and optional tooling has hooks/catalog/telemetry behavior. No framework is required by its critique concepts. | **Primary future review aid:** targeted critique → audit/adapt/harden → polish. Prefer a reviewed, pinned, explicitly invoked setup; no blanket rewrite, automatic hook or context-file generation. Document actual tool behavior before enabling it. |
| [Hallmark](https://github.com/Nutlope/hallmark/tree/407fa689f4a276f2fd389208d271d0fef08f5058), MIT | Documents Codex and a custom mode, plus report-only audit. Node ≥18; browser lint additionally requires Chrome and puppeteer-core. Theme selection and hero-first workflow bias toward websites; fresh-context review can invoke additional agents. | Occasional custom identity/anti-template critique. Avoid theme-dealing as product strategy and hero-first generation for workspace screens. Do not install its browser stack or launch extra reviewers implicitly. |

Recommended combination: existing `design:design-critique` + `design:design-system` for decisions; **Impeccable for targeted critique/QA**, Pro Max as a research lookup, Hallmark as an occasional second aesthetic lens. Use accessibility review, UX copy and handoff skills at their respective gates. Three simultaneous generators would increase inconsistency. Installation is a separate owner/tooling decision; no dependency or skill installation occurred here.

## Architecture readiness

The existing modular ES JavaScript is sufficient for this phase. A framework migration would mix layout change, behavior change and data migration without solving authorization or persistence semantics.

Proposed one-way dependency boundary:

```text
DOM views + semantic CSS
        ↓ user intents / render models
screen controllers + draft / route / selection state
        ↓ validated commands
pure schema / field rules / formatting       navigation guard
        ↓                                    (PR #7 retained)
repository interface → localStorage adapter now
                     → approved server adapter later
```

1. **Views own presentation only.** They receive a view model and callbacks, never import storage or the application entry point. Move escaping/formatting out of `dashboard.js` when an authorized extraction needs it. Current circular UI imports through `app.js` are the immediate coupling to reduce.
2. **State has explicit owners.** Keep the working builder draft separate from persisted forms; track selected question/panel in view state. Accepted route identity is committed by PR #7's guard, not click handlers. Switching phone panels must retain the same draft object. Rerendering must not destroy focused controls or input selection.
3. **Data access becomes asynchronous behind a small interface.** For example, `loadForm`, `saveDraft`, `listResponses`, `submitResponse` resolve a documented success or error result. Keep current synchronous storage functions intact while introducing an adapter incrementally; do not change every caller in one step. Distinguish empty, not-found, unavailable, corrupt, invalid and conflict outcomes. PR #7's fallback reads still cannot convey all of these distinctions to a view.
4. **Acknowledgement is an invariant.** A successful local write may say “Saved in this browser.” Only an eventual server receipt may say a public response was received. Disable duplicate in-flight actions without discarding input. A slow response for form A must not replace form B after navigation; controllers need request identity/cancellation semantics.
5. **Field definitions are shared, DOM rendering is not the domain.** Preserve the eight types and PR #7 validators/tests. Extract a field registry gradually for configuration, input rendering, validation and formatting; maintain parity between preview and respondent views. Do not silently coerce option labels to new IDs, rewrite old dates or normalize stored answers.
6. **Cloud boundaries remain proposals.** Immutable published snapshots, submission version association, authorization/RLS, server validation and idempotency precede a real public runner. Public views receive only approved schema/context. No service credential belongs in a view. Cross-device collection needs a server; clean CSS cannot make it exist.
7. **Legacy recovery remains explicit.** Preserve `dataforge_forms`, `dataforge_records`, `dataforge_settings`, IDs and raw record shapes. Keep JSON backup. Some invalid legacy schemas are intentionally blocked by #7; future recovery must explain retained data and offer reviewed repair, not overwrite it. Do not fabricate missing historical versions. localStorage still has no transaction or cross-tab conflict resolution.

If faculty later permits React, these pure rules, repository contract and controller tests should survive while the DOM renderer changes. Avoid building a custom framework now to anticipate that possibility.

## Responsive contract

| Viewport | Intended behavior and study coverage |
| --- | --- |
| 320–375 phone | One builder panel; explicit Outline/Canvas/Settings controls, no drag-only actions. Form content wraps, controls remain usable. Review toolbar is study-only. |
| 390–430 phone | Same model with modest gutters. Respondent context details collapse; questions remain in a conventional scrolling form. Response detail stacks; A's table scrolls inside a labelled region, B uses a ledger. A compact list alternative should be user-tested before response implementation. |
| 844×390 landscape | Scrollable page; no fixed bottom toolbar or full-height panels competing with keyboard/short viewport. |
| 768×1024 portrait | Single active builder panel, state preserved across changes; wider canvas. |
| 1024×768 landscape | A uses outline/canvas; explicit settings control replaces the outline with contextual settings. B retains document/outline with settings below when requested. No squeezed three-panel grid. |
| 1280–1440 laptop | A's three regions; B's outline/inline editor. Scope global navigation to the task. |
| 1920 desktop | Constrain workspace and text measures; use the extra space for comparison, not stretched prose. |

Breakpoint values are layout outcomes, not device detection. Production must additionally test 200% text enlargement, 400% reflow, browser zoom, virtual keyboards, safe areas, dynamic viewport height and orientation changes with an unsaved draft. Those are not certified by the geometry checks.

## Governance and implementation sequence

After direction approval, record the decision in the existing audit/decision record. Turn `system-proposal.md` into the selected system rather than maintaining two competing masters. Retain this dated review and captures as evidence. Recommended repository artifacts: one approved system, component/state contracts, a focused screen brief per active task, and a QA record attached to each design PR. Avoid a growing collection of overlapping roadmaps.

Proposed future AGENTS addition (not activated by this review):

> Read the approved design system and active screen brief. Preserve the reliability contracts and existing data. Use semantic tokens and approved components; explain exceptions. Include before/after evidence in both themes, representative viewports and failure states. Do not update visual baselines solely to make a failing comparison pass. User-approved product requirements outrank skill-generated recommendations. Unavailable features must not appear operational.

| Priority / sequence | Bounded deliverable | Gate |
| --- | --- | --- |
| **0 — owner decision** | Review #7 independently; select A or B and editing model. Resolve faculty/backend and font/tooling questions separately. | No merge, redesign or backend work merely because this study exists. |
| **1 — contracts and evidence** | After #7 is accepted through its own PR, branch from updated develop; preserve eight behavior regressions and add targeted browser tests for existing create/edit/save/fill/error journeys. Define component states and focus contract. | Failed save retains draft; cancelled route preserves identity; malformed/missing forms remain blocked. |
| **2 — design primitives** | Approved semantic tokens, theme mapping, type/spacing and native control states in an isolated component reference first. | Both themes, keyboard, contrast and zoom reviewed; no app-wide token swap without screen evidence. |
| **3 — bounded view/controller seams** | Extract shared escaping/formatting and one screen's data interface; establish async result handling without changing formats. | Same behavior before/after; storage failures and stale results tested. |
| **4 — builder and local runner** | Authorize one screen at a time; preserve commands, validation and navigation. Mobile panel transitions and preview parity first. | Usability tasks completed on phone and laptop; no functional regression. Public collection still unavailable. |
| **5 — existing management screens** | Forms list, dashboard and settings consistent with chosen system; honest capability/navigation copy. | Existing search/sort/duplicate/delete/backup preserved; truthful empty/failure states. |
| **6 — conditional cloud/records** | Only after faculty and backend authorization: versioned publication and secure submissions, then real response list/detail and portability. Use this study as a visual brief, not working code. | Ownership isolation, receipt integrity, historical meaning and CSV/XLSX round-trip acceptance. |
| **7 — polish and marketing** | Landing identity, motion refinements and broader visual coverage after real journeys work. | Claims match shipped functionality; no invented analytics. |

**Mandatory:** reliability preservation, truthful capability/state language, accessible controls/errors, responsive panel behavior, explicit design decision. **Important:** consistent typography, semantic themes, smaller view/controller boundaries, response scanning and portability context. **Optional:** custom font/mark refinement, restrained transition polish, advanced drag gestures. None should hold fundamental task quality hostage.

Critique loop: state the user task → sketch alternatives → inspect in browser → run keyboard/failure/long-content cases → record prioritized findings → owner accepts the bounded direction → implement → compare before/after and regression results. Use 3–5 representative educators/organisers/respondents for formative tasks; do not present a tiny study as statistical validation. Measure completing a form edit, recovering from failed save, correcting a respondent error and locating an export's scope. A visual score alone is not a release gate.

## Verification and limits

[QA evidence and reproduction](../../design/explorations/README.md) records 96 Chromium geometry cases, 27 study interaction assertions, 24 captures, key color contrast calculations and the actual scope of repository CI. No application behavior changes were made. No Supabase/Vercel connection, authentication, real responses, analytics, CSV/XLSX implementation or production dark theme was delivered.

Human screen-reader testing, touch hardware, Safari/Firefox, zoom/text scaling, high contrast/forced colors, long multilingual content, performance on low-end phones and user task validation remain. Font fallback metrics are not locked. A's compact table and B's longer pages need usability comparison. The owner should select the direction before these studies become implementation guidance.
