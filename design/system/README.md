# Tidal component foundation

Open [index.html](index.html) through a local static server. From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory .
```

Visit `http://127.0.0.1:8765/design/system/`. The showcase uses ES modules, so use HTTP. A static preview server is not an application backend. Stop with Ctrl+C when finished. No dependencies/install/build, remote font, application import, persistence or service connection is required.

- `../../main/css/tidal/tokens.css`: scoped semantic values, type/space/focus/motion and independent themes.
- `../../main/css/tidal/components.css`: opt-in reusable classes, native controls, states, table region and dialog.
- `showcase.css`, `index.html`, `showcase.js`: reference layout and temporary illustrative interactions; never import specimen layout into production.
- `model.mjs`: pure temporary editor state; no storage or production schema rules.
- `verify-browser.js`: reproducible browser-tool function, not an npm/CI browser dependency. It creates and closes an isolated context, loops viewports/themes/column counts and exercises keyboard/failure/mode boundaries. Localhost and screenshot paths are intentionally explicit for this workspace; adjust them for another checkout. No app data is touched.
- `evidence/`: six full-page light/dark desktop/phone/200%-text captures and machine-readable results.
- [Authoritative system and screen integration plan](../../docs/design/system.md).
- [Skill provenance/setup](../../docs/design/skills.md).

## Verification — 6 November 2026

Four Node design-contract tests enforce text/status/action/control/focus contrast in both themes, draft isolation/invalid preview recovery, and local showcase asset references. Run:

```sh
node --test tests/design-system.test.mjs
node --experimental-default-type=module --test tests/foundation.test.mjs
node --test scripts/validate.test.mjs
```

The existing `Repository validation` job now runs all 17 tests plus syntax/assets/whitespace/prohibited-file checks. Its original asset scanner remains scoped to `main/`; the design test separately checks the new showcase's static HTML/module references. No application tests were weakened or removed.

Browser-tool evidence: **48 geometry cases** (light/dark × 8 viewports × 3/8/20 columns), **63 interaction assertions**. Viewports: 320×740, 390×844, 844×390, 768×1024, 1024×768, 1280×800, 1440×1000, 1920×1080. No page overflow, uncaught page errors or external requests. Table overflow is deliberately contained and keyboard-focusable.

Checks include system theme/explicit override; skip link; email error association/focus/input retention/correction; native radio arrows; literal user text; synchronized selection; invalid question recovery; preview isolation/draft retention; empty/loading/error/denied/closed/invalid state examples; safe dialog focus, wrap, Escape and return; opaque focus; 200% root-text enlargement at phone width; forced-colors/reduced-motion emulation; zero local/session storage writes. The browser runner is executed using the existing tool's `filename` option, not by Node alone. Its check output is in `evidence/results.json`.

An initial dark-modal check found native Shift+Tab could move focus to browser chrome (body became active). The confirmation reference now explicitly wraps its two actions; the repeated complete run passes. System-media preference checks wait for the asynchronous change event before asserting. These harness/interaction findings were resolved rather than relabelled as passes.

## Remaining limits and review

This is a foundation reference, not production screen integration or a complete UI library. There is no production autosave, server acknowledgement, response CRUD/search/pagination/export, public publication, auth or analytics. Example state selectors illustrate messages; they do not simulate real server security. Editing labels here does not replace the production schema validator. Preview answers clear on exit, while temporary labels survive. The dialog is a two-action confirmation; other dialog contents need their own focus review.

Measured reflow at 320 CSS px corresponds to the width used for 400% reflow assessment from a 1280 px layout, but native browser-menu zoom was **not** exercised. Root font scaling at 200% is text scaling, not browser zoom. Full WCAG certification, screen-reader announcements, Safari/Firefox, physical touch/virtual keyboards, multilingual/RTL text, low-end performance and cross-platform font metrics remain. No automated accessibility engine was installed. Individual components need production validation under the actual application cascade and data.

The project skill was manually adapted/reviewed, with implicit invocation disabled; it has not run the upstream Impeccable detector/launcher or independent sub-agent assessments. Do not claim an upstream audit pass. It becomes discoverable after Codex refreshes skills (normally next turn).

Review this milestone before integrating any screen. PR #7 is already merged; no production code, localStorage format or routing/validation contract changes in this milestone. Retain its eight regression tests and use updated develop for the next authorized PR.

## Student handoff

- **Why tokens?** They name roles (text, surface, action), so each theme can assign readable values without changing component markup.
- **Why scope CSS?** `.df-system` opts a surface in; existing application styles/data continue working until a screen is deliberately integrated.
- **Why separate preview state?** Answer entry must not mutate the form definition. The model retains draft labels and prevents edits while previewing.
- **Why scroll the table region?** Response schemas can add columns; the dataset must remain inspectable without forcing the whole page wider than a phone.
- **What do tests prove?** Specified contrast pairs and state invariants, plus observed Chromium interactions. They do not prove backend security, full accessibility or production-screen compatibility.

Small exercise: add a new temporary question label to `createEditor` and corresponding outline fixture, then show how blank labels block preview while existing draft labels survive the mode switch. Do not change the real application's schema or storage to perform this exercise.

## PR #9 preflight corrections

Three corrections only: the control reset uses low-specificity `:where` so button labels compute to weight 600; focused table descendants use a full 3px inset outline to avoid scroll-edge clipping (the primary variant uses its contrasting on-action color); invalid inputs retain a 1px border and add an inset error ring rather than changing border width. Normal help/error text may still take space when shown; the correction removes border-induced control/content shifts, not necessary error-message reflow.

The focused browser regression failed against the old button reset (weight 400). Before correction the email input content area shrank from 356×42 to 354×40 CSS px when invalid, and an edge fixture had an outward 3px outline plus 3px offset. The updated runner verifies computed label weight and unchanged bounds/borders/padding/content dimensions for email, textarea, number and select at 390 and 1440 px in both themes. Keyboard Tab reaches both edges of an intentionally flush scroll fixture, covering filled-primary and secondary buttons; outline bounds remain inside the scrollport horizontally and vertically. Four close-up focus captures supplement the refreshed six full-page captures. The complete run passes 48 geometry cases and 63 assertions. Browser assertions remain tool-assisted, separate from CI's 17 Node tests. No application source, app tests, storage formats or Stage 1 integration changed.

Stage 1 relocates the two canonical reusable stylesheets to `main/css/tidal/` so the normal application root can serve the component preview. This showcase references those same files; there is no second palette copy. See the [Stage 1 handoff](../../docs/design/preview-stage1.md).
