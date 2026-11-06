# Tidal builder integration handoff

6 November 2026 · branch `design/builder-integration` · review before merge.

## Decision and boundaries

PR #10 was verified merged into `develop` at `9537804e0f00c17b2d91819540ac4ef52f261ca8` before the local branch was fast-forwarded and this task branch created. PR #7's reliability ancestry and tests are retained. PR #8 remains a visual reference; no prototype application logic was imported. The authoritative visual specification remains [system.md](system.md).

Faculty has now confirmed the academic submission is frontend-only HTML5/CSS3/vanilla JavaScript. No framework, TypeScript, backend, SDK or runtime dependency was added. Blueprint v2 remains the longer-term cloud product specification; its canonical document is unchanged. Local records are not centralized or synchronized responses.

## What changed

- The existing builder now uses Tidal tokens and scoped legacy aliases: ocean-teal selection, ruled question sequence, persistent outline, contextual settings and light/dark themes. The builder occupies the application shell only while its route is active. Other screen implementations and shared legacy stylesheets are unchanged.
- One selected field ID drives outline, canvas and inspector. Ordinary selection synchronizes regions without focusing an input; explicit Edit opens settings and focuses its label. Offscreen questions are revealed with nearest scrolling. Add, duplicate, reorder and delete keep a meaningful selection/focus. Typing updates canvas/outline without rebuilding the active inspector input.
- Desktop at 1200px and above shows three regions; 801–1199px shows outline/canvas or canvas/settings; 800px and below shows dedicated Outline, Canvas and Settings views. Keyboard-operable buttons expose pressed state. Side regions scroll independently on suitable widths, with inset outline focus. Long question labels wrap rather than truncate.
- The theme selector is builder-only and memory-only, with System, Light and Dark choices. Builder preview, confirmation and toasts share the resolved theme only during the builder route. Returning to Forms restores the legacy shell. No global preferences or saved settings are changed.
- Save feedback distinguishes dirty state, successful browser-local save and failure. Invalid drafts focus the relevant question; failed storage writes keep the dirty draft and previous stored bytes for retry. Missing/malformed/unreadable forms fail closed without fallback creation or overwrite.
- Respondent preview uses a native modal dialog and a detached JSON snapshot of the current draft. Its native controls cover all eight types, with fieldsets/legends for radio/rating and associated errors. Preview validates with the unchanged shared validator, retains answers on errors, clears them on close, and never imports storage. Numeric radio choices replace the inaccessible clickable-star preview interaction; rating data remains the same numeric value. The editor's inert field illustrations remain distinct from interactive preview.
- A native preview is closed before an unsaved-navigation confirmation opens, preventing the native top layer from hiding the guard. Cancel restores builder focus. The existing navigation controller still owns route consent and commitment.

## Student-friendly architecture

`builder.js` still owns the working form, last saved snapshot, selected field and existing editing commands. A working copy protects the saved form until explicit Save succeeds. `builder-view.js` renders the outline, selection, local theme and status only; it has no storage responsibilities. `builder-preview.js` renders temporary answers against another copy, then calls the existing validator. `storage.js`, `schema.js`, `field-rules.js`, `validation.js` and `navigation.js` retain their contracts and implementations.

This is separation of present responsibilities, not a speculative backend adapter. Future cloud work would first need separate authorization and a defined persistence contract. No data migration is required to review or revert this PR. Reverting the integration commits changes presentation/interaction code, not browser data formats.

## Changed file groups

| Files | Purpose |
| --- | --- |
| `main/app.html`, `main/css/tidal/builder.css` | Builder markup, native preview and scoped visual integration |
| `main/js/builder.js` | Existing commands plus synchronized editing, save feedback and preview lifecycle |
| `main/js/builder-view.js`, `main/js/builder-preview.js` | Presentation-only helpers and detached temporary preview |
| `main/js/app.js` | Builder route styling lifecycle and preview/confirmation focus coordination |
| `tests/builder-integration.test.mjs`, `tests/preview-integration.test.mjs`, `.github/workflows/validate.yml` | Real command regressions, authorized asset coexistence and CI inclusion |
| `design/builder-integration/` | Browser runner, synthetic workflow reports and real screenshots |
| `README.md`, `AGENTS.md`, audit, this handoff and system integration note | Resolved faculty decision and bounded implementation record |

## Verification evidence

[Before/after gallery](../../design/builder-integration/index.html), [light report](../../design/builder-integration/evidence/workflow-light.json), [dark report](../../design/builder-integration/evidence/workflow-dark.json), [browser runner](../../design/builder-integration/verify-browser.js).

The two isolated Chromium runs each passed 62 assertions. Actual dashboard creation → existing Forms edit → configure → validate → save → preview → reopen flows use synthetic local application state. Each run checks both themes at 320×740, 390×844, 844×390, 768×1024, 1024×768, 1280×800, 1440×1000 and 1920×1080. No document overflow was measured. Phone/tablet panel access, long labels and 200% root-text sizing pass. Forced-colors emulation is detected; this is not full high-contrast certification.

Failure evidence includes injected quota/write failure and retry, blocked localStorage, malformed schema, missing form, invalid field label, required preview answer, numeric step mismatch and cancelled direct-hash navigation. Existing record bytes remain identical through editing, preview, duplication, reordering and deletion cancellation. A computed-style signature confirms the legacy shell's font, background, color, margin and display restore after leaving the builder. No unexpected page errors occurred.

Keyboard checks cover outline focus retention, explicit Edit/typing, Enter prevention in settings, Alt+Arrow reordering, modal Tab wrap, Escape and navigation cancellation. Rendered contrast samples for outline, counts, panel headings/subheadings and status meet 4.5:1 in both themes; the existing token contrast tests cover approved component budgets. These samples are not an exhaustive accessibility audit.

Local validation: all four repository validators and 21 Node tests pass (5 validator, 8 preserved reliability, 2 new actual builder-command, 4 design-system and 2 preview integration). The two new tests verify editing preserves original IDs/types/records and a failed save preserves previous bytes/dirty state for retry. Browser runs are tool-assisted evidence, not GitHub Actions browser jobs; no browser dependency was installed. The PR's actual `Repository validation` result must be checked before owner review/merge.

Run the documented validators after staging new tracked files, then:

```sh
node --test scripts/validate.test.mjs
node --experimental-default-type=module --test tests/foundation.test.mjs tests/builder-integration.test.mjs
node --test tests/design-system.test.mjs tests/preview-integration.test.mjs
python3 -m http.server 8765 --bind 127.0.0.1 --directory .
```

The browser tool can execute `design/builder-integration/verify-browser.js` against this server (its function accepts an optional second argument `dark`). It creates isolated contexts; it never uses owner browser storage. Before captures are from the actual pre-integration builder; after captures use actual editing workflows, not PR #8's mock application.

## Focused design critique

Explicit `$dataforge-impeccable` review retained the disciplined outline, selected teal edge, contextual inspector and quiet editor hierarchy. Bounded corrections addressed label truncation on phones, action target sizing, hidden internal IDs (available under Field reference), sticky contextual panels, readable helper type, inset scrolling-region focus and preview/guard layering. Editing and answering now have different task instructions and interaction surfaces.

DataForge manual Impeccable adaptation; single-context review; upstream detector and independent sub-agent assessments not run.

## Remaining risks and next review

- Chromium emulation is evidence, not physical-device or assistive-technology testing. Safari/iOS, Firefox, screen readers, browser-menu 200%/400% zoom, virtual keyboard occlusion and physical touch remain manual review items. Root text sizing and 320px reflow do not certify every browser's page-zoom behavior.
- Browser-local storage remains capacity-limited, browser/profile-bound and fallible. No cloud publishing, authentication, cross-device persistence or security isolation is claimed. Backup remains the existing Settings workflow.
- Existing legacy editor illustrations are inert and some browser-native controls differ across platforms. Reordering uses explicit up/down controls and keyboard shortcuts; no drag-and-drop is claimed.
- Large forms still rebuild canvas and outline on field edits; no virtualization or performance guarantees were added. Measure realistic large forms before optimizing.
- GitHub CI covers Node/static regressions; the browser suite currently requires the documented browser tool and local server. No full application or release-readiness certification is implied.

Review this builder PR first. After approval, separately authorize and test runner integration, then Forms/response management, then dashboard and landing; keep shared semantic primitives scoped as each screen is validated. Do not promote to staging/main, merge this PR or expand to another screen during this milestone.
