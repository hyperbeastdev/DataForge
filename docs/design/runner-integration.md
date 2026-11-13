# Tidal local respondent integration — review handoff

6 November 2026 · `design/runner-integration` · owner review before merge.

## Baseline and scope

PR #11 was verified merged into `develop` at `879e8c3bbb4e8f6457b154bfa74e98ce066e97e6`. Local develop was fast-forwarded to that commit and this fresh branch created from it. PR #7's reliability changes/tests and PR #11's builder remain intact. PR #8 supplies visual reference only; no illustrative application logic is imported. [system.md](system.md) remains the single maintained design specification; this file records the implementation and evidence, not a second specification.

This milestone integrates only the existing `#fill?id=…` browser-local runner. It does not implement public publishing, authentication, cloud submission, analytics or another screen. HTML5/CSS3/vanilla JavaScript remain the complete runtime stack. No dependency, backend, storage migration, canonical blueprint change or deployment is included.

## Respondent experience

The runner uses a quiet DataForge masthead, one title/context, numbered questions and a single primary submission action. Administrator navigation, editing controls and lingering owner toasts are hidden only during the fill route. Links to the local workspace appear on completion/unavailable states, rather than distracting from answering. Existing workspace screens recover their original shell on exit.

Forms with any nonblank description use a two-column context/form layout at widths of at least 1100px. The title, description and question metadata occupy the left column, and native answer controls occupy the right. The desktop grid uses 5:6 proportions within 72rem, a responsive gap and a teal top edge on the form. Forms without a description keep a compact column (maximum 42rem). Smaller screens always use normal page scrolling; no fixed action bar, internal form scrollport, sticky context or one-question-per-screen constraint obscures fields. Required context remains visible. Long labels, guidance, errors and choice labels wrap.

The runner reuses semantic tokens and native controls. Light/dark/System choice is memory-only, independent of builder choice and stored settings. System preference changes are observed; explicit choice wins. Runner aliases handle legacy heading/paragraph colours without global overrides. Labels and numbered indices establish hierarchy without decorative cards around every question.

All eight types remain: text, number, email, date, select, radio, rating and textarea. Native rating radios replace the old custom star-button group, retaining arrow/Space interaction and numeric rating data. The rating range follows the validated schema, including non-default minimums. Text/numeric/date constraints are reflected in controls and the unchanged validator remains authoritative. Existing placeholder/rows/maxLength settings are respected.

## Error, save and focus behavior

- Visible labels and fieldset/legend groups expose required/optional state. Every answer control references its help/error text and receives `aria-invalid` when needed; radio/rating groups mark all their controls.
- Submit reads current native form values, including autofilled or programmatically updated values. It does not trust a second cache of answer values. Validation never resets the form.
- Errors appear beside fields and in a linked summary. First-invalid focus goes to an actual native control, including rating. Summary links focus their question without changing the application hash route. Previously invalid fields are revalidated on edits; a still-invalid error remains visible instead of disappearing on the first keystroke.
- Persistent local-save failure guidance keeps every entered value and enables retry. Success renders only after `storage.addRecord` acknowledges a successful write. Repeated events from the completed form cannot write a second record. This is an in-memory duplicate guard, not cross-tab or durable idempotency.
- The completion heading receives focus and says the response is saved in this browser/profile, not sent to a server. Submit another reloads the saved form with blank controls; it creates no record by itself. Clear answers is an explicit existing action and never deletes stored records.
- Route entry focuses the visible form/state heading after its view is activated. Keyboard users can reach questions directly and Shift+Tab back to theme selection. Failed writes focus visible recovery text near Submit; success focuses the receipt heading.
- Colour feedback uses approved short transitions; receipt fade follows acknowledgement. Reduced motion disables the receipt animation and reduces token durations to zero. No delay or animation conceals a failed write.

## Architecture and viva explanation

`form-runner.js` is a local respondent controller and safe DOM renderer. It loads and validates a saved schema before creating any controls; every load clears old form identity before early returns. Missing, blocked/unreadable, invalid and empty forms fail closed without falling back to a different form or overwriting data. Schema-supplied text is inserted through DOM text/value properties rather than concatenated HTML.

`runner-submission.js` is a small synchronous boundary, not a speculative backend abstraction. It calls the existing shared validation, builds the exact existing `{label,type,required}` field metadata snapshot, and calls the existing storage helper. Its result is invalid, failed or saved. The UI controls focus and rendering based on that result. The form DOM owns temporary answers until an acknowledged success; neither this helper nor validation clears them.

`storage.js`, `schema.js`, `field-rules.js`, `validation.js` and `navigation.js` are unchanged. Ratings remain numbers; other control values remain strings. Field IDs, `dataforge_forms`, `dataforge_records`, settings keys and record/metadata formats are unchanged. Earlier stored records are not rewritten. The existing partial metadata is not immutable published versioning, and this milestone makes no such claim.

The legacy runner's string templates and custom rating event/cache logic were replaced inside the runner module to establish native semantics and remove duplicate answer state. This is a bounded respondent rendering change, not an application/framework rewrite. `app.js` only sets the route styling lifecycle, respondent page title and entry focus. `main/app.html` only opts the fill section into Tidal and loads its scoped stylesheet.

Builder preview is unchanged: `builder-preview.js` renders a detached draft and never calls the submission helper. Actual runner rendering does not import preview state. Regression workflows verify that temporary preview input never appears in runner answers or stored records.

## Changed files

| Files | Responsibility |
| --- | --- |
| `main/js/form-runner.js` | Respondent DOM, theme, field errors, answer collection, focus and lifecycle |
| `main/js/runner-submission.js` | Shared validation and acknowledged local record write; context-layout choice |
| `main/css/tidal/runner.css` | Scoped responsive runner, theme aliases, focus-safe layout and motion |
| `main/app.html`, `main/js/app.js` | Fill-only opt-in and route entry/exit coordination |
| `tests/runner-integration.test.mjs` | Five actual submission/contract regressions |
| `tests/preview-integration.test.mjs`, `.github/workflows/validate.yml` | Authorized opt-in assertion and CI inclusion, stable check name retained |
| `design/runner-integration/` | Real before/after captures, workflow runner and measured reports |
| README, audit and system integration note | Bounded implementation record and links |

## Evidence and reproduction

[Actual before/after gallery](../../design/runner-integration/index.html) · [light report](../../design/runner-integration/evidence/workflow-light.json) · [dark report](../../design/runner-integration/evidence/workflow-dark.json) · [builder regression report](../../design/runner-integration/evidence/builder-regression.json).

The real runner workflows use isolated browser contexts: dashboard create → builder add/configure all eight types → save → detached preview → Forms open local runner → enter/correct answers → injected write failure → retry → inspect persisted record → reload. No responses are seeded or presented as real product data; records in test contexts result from actual test submissions. Owner browser storage is never used. Before captures show the pre-integration runner with a comparable synthetic eight-type form definition; after captures show the actual integrated UI.

Each light/dark workflow passes 62 assertions (124 total), including required errors, still-invalid edits, linked error focus, native rating keyboard changes, persistence failure/retry, repeated submission event, field metadata/numeric rating, byte-identical saved forms, record survival, reset, submit-another, heading focus, keyboard-visible focus, empty/invalid/missing/no-ID/blocked-storage routes, and builder-preview separation. No unexpected page errors occurred. The previous builder workflow additionally passes 62 assertions; its runner is executed without recapturing or modifying its historical images.

Both themes are measured at 320×740, 390×844, 844×390, 768×1024, 1024×768, 1280×800, 1440×1000 and 1920×1080. No document overflow or fixed answer controls were found. Short landscape can scroll the last answer into view. Long context/labels and 200% root-text sizing reflow; forced-colors emulation is exercised. Rendered text samples meet 4.5:1 in both themes; the existing design-system tests retain token contrast budgets. A computed-style signature verifies legacy shell font, colour, background, margin and display restore on exit. Emulated system-theme changes and explicit override pass.

Full validation commands (stage new files first because validators use tracked paths):

```sh
node scripts/validate.mjs syntax
node scripts/validate.mjs assets
node scripts/validate.mjs whitespace
node scripts/validate.mjs prohibited
node --test scripts/validate.test.mjs
node --experimental-default-type=module --test tests/foundation.test.mjs tests/builder-integration.test.mjs tests/runner-integration.test.mjs
node --test tests/design-system.test.mjs tests/preview-integration.test.mjs
```

The suite totals 26 Node tests: 5 validator, 8 preserved reliability, 2 preserved builder-command, 5 runner, 4 design-system and 2 preview integration. Runner tests exercise acknowledged writes, eight-type data/metadata representation, no input/schema mutation, rejection without writes, quota failure/retry, corrupt-record preservation and context composition. Repository validators and Gitleaks are separate checks. The PR's actual `Repository validation` Actions result must be verified before merge; browser evidence is tool-assisted, not an Actions browser job.

Serve the repository root with `python3 -m http.server 8765 --bind 127.0.0.1 --directory .`; open `main/app.html`. The browser tool can execute `design/runner-integration/verify-browser.js`; its optional second argument selects the failure/success workflow theme. Stop the temporary server after review. No package install is needed.

## Focused manual critique

Explicit `$dataforge-impeccable` review first assessed hierarchy and task clarity from actual captures. Preserve the calm masthead, single title, numbered field rhythm, native choices and separation of context from answering. Substantiated corrections: scoped legacy text aliases restore dark-theme heading/description contrast; owner toast remnants are hidden during answering; summary links give direct recovery; native rating avoids an incomplete custom radio model; route focus moves from hidden owner controls to the respondent heading. Checks then cover themes, contrast, narrow/short/wide layouts, focus, long content and failure recovery.

DataForge manual Impeccable adaptation; single-context review; upstream detector and independent sub-agent assessments not run.

## Limitations and next gate

- Physical iOS/Android keyboards and viewport resizing, Safari/Firefox, screen readers, speech input and native browser-menu 200%/400% zoom remain manual review items. Short viewports/root text enlargement are representative emulation, not physical-device or native zoom certification. Contrast samples and semantics do not certify complete WCAG conformance.
- All forms/records remain browser/profile/origin-local, capacity-limited and fallible. No cross-device collection, confidentiality, authentication, immutable publishing or cloud receipt exists. Settings backup remains the existing recovery workflow.
- Answers survive validation and storage failures within the open runner. Reloading or leaving deliberately loses unsubmitted answers, as before; no draft autosave, navigation guard or new storage key is introduced. Clear answers intentionally resets inputs. Data already saved is unaffected.
- Cross-tab writes/schema edits, deleted-form races, durable idempotency, very large forms and performance budgets are not solved here. Existing partial `fieldMeta` retains historical limitations. No service or concurrency guarantee is implied by the synchronous submission boundary.
- Native date/select/radio appearance varies by platform. Rating presentation changes from stars to numeric native choices; its accepted range and record value remain compatible.

Review this unmerged PR first. No builder, dashboard, forms/response workspace or landing redesign, release promotion or next-screen work is included or authorized by this handoff.


The desktop-layout correction restores the owner-approved composition for short descriptions, including two-line venue/time details. The earlier 240-character/four-line threshold is superseded. All 57 Node tests and 71 focused Chromium browser checks passed. Browser coverage includes eight viewport sizes in both themes, short/two-line/long/blank descriptions, unchanged form/record bytes, invalid submission focus, entered-answer retention across resizing, failed persistence and successful retry, and 200% text reflow. The repeatable harness is `design/runner-integration/verify-layout.js`; `evidence/layout-checks.json` and `evidence/layout-{light,dark}-{390,1440}.png` contain verification evidence. Screenshots use isolated test forms. Safari/Firefox and physical-device keyboard testing remain pending.
