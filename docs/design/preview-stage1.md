# Production design-system integration — Stage 1 handoff

Scope: the existing `main/_preview.html` reference only. PR #9 was verified merged into develop at `25407fd3de1e807504eae9010cf811187b9ca4a6`; local develop was fast-forwarded before creating `design/preview-integration`. PR #7's application code and tests are preserved. PR #8 remains visual reference; none of its illustrative application logic was imported.

## Implementation

- Retained the preview's component sections and legacy CSS links. Added Tidal classes to individual controls and a **preview-scoped semantic alias bridge** for existing components. No global palette or application CSS rewrite.
- Relocated the canonical reusable `tokens.css` and `components.css` from `design/system/` to `main/css/tidal/`, without duplicating the system. This makes assets available under the normal `main/` static root and satisfies the repository asset boundary. The isolated showcase points to those same files; its specimen layout/logic is not imported by the application preview. Token values and component rules remain unchanged.
- `main/css/tidal/preview.css` owns aliases and narrow coexistence overrides. Only `_preview.html` imports it. Existing `main/css/tokens.css`, `base.css`, `components.css`, app shell, router, builder, runner and storage modules are unchanged.
- `main/js/preview-components.js` owns in-memory theme selection, a native confirmation demonstration and email error/recovery. It imports no application module and accesses no storage or backend. Theme follows system preference until explicitly chosen; it never changes workspace settings.
- Added visible fixture disclosure, real label/control associations, help/error IDs, required semantics, a labelled table scroll region, accurate nonfunctional table-header copy and a skip link. Static metrics, records and notification outcomes remain explicitly fictional.
- Replaced the permanently visible modal mock-up with a labelled native dialog. Safe initial focus, focus wrapping, Escape, return focus and cancellation after an earlier confirmation are verified. No destructive application action exists.

## Focused critique

**DataForge manual Impeccable adaptation; single-context review; upstream detector and independent sub-agent assessments not run.** `$dataforge-impeccable` was explicitly invoked and its local instructions followed. No launcher, hooks, package installation or generated specification.

Initial visual judgment, before quantitative checks: preserve the broad specimen coverage and practical component grouping; improve faint helper text, oversized static dialog chrome, ambiguous success examples and unlabeled controls. The objective is an honest component reference, not a new dashboard composition. The Tidal direction improves type and state consistency without discarding legacy component coverage.

Verified corrections made during integration:

- Existing reset removed native dialog auto margins: a scoped margin restores centered, bounded placement.
- Legacy input focus/error selectors competed with the new component states: preview-only overrides retain the approved focus ring and fixed error geometry. The legacy `input-error` class now clears with the accessible error state after correction.
- Toggle's hardcoded white thumb was weak on the dark theme's pale accent: the preview uses the on-action token for the thumb.
- The old off-canvas sidebar transform leaked into the inline navigation specimen at narrow widths: a preview-only override keeps that specimen visible, without modifying application navigation.
- Native dialog returnValue can survive reopening: reset it before opening so Escape never repeats an earlier confirmation outcome.

No known blocking issue remains in the tested reference. Production cascade behavior on other screens is not certified by this preview. Preserve semantic aliases and test each future adoption independently.

## Verification and evidence

[Before/after gallery](../../design/preview-stage1/index.html), [browser results](../../design/preview-stage1/evidence/results.json), and [reproducible browser-tool runner](../../design/preview-stage1/verify-browser.js).

- Before captures at 1440/390 from the untouched baseline. The old preview was light-only; no invented dark baseline is shown. After captures at the same widths in both themes, plus 200%-text/long-content examples.
- **14 geometry cases**: light/dark × 320×740, 390×844, 844×390, 768×1024, 1024×768, 1440×1000, 1920×1080. No page-width overflow; root overflow hiding is disabled for this preview so it cannot mask failures. Tables scroll internally.
- **48 browser assertions**: actual legacy-plus-Tidal cascade; non-opted legacy controls identical before/after loading the new sheets; theme/system preference; rendered text contrast ≥4.5 for sampled helper/error/primary/badge/navigation text; label associations; 600 button weight; disabled controls; retained input/error recovery; stable error geometry; native radio keyboard; modal keyboard, short viewport and return-value behavior; table focus; long content/200% root text reflow; forced-colors emulation; untouched local/session storage; no script errors.
- The original isolated foundation suite also passes **48 geometry cases and 63 assertions** after stylesheet relocation, with its temporary outputs kept outside tracked baseline evidence.
- Two new Node integration-boundary tests ensure only the preview opts into application Tidal assets, the preview script has no persistence/network/application imports, and migration bridge selectors remain opt-in. Existing four design-contract, five validator and eight reliability tests remain: **19 Node tests total**, run by the same `Repository validation` check. Asset validation now covers the canonical styles and preview script under `main/`.

Commands: `node scripts/validate.mjs syntax`, `assets`, `whitespace`, `prohibited`; `node --test scripts/validate.test.mjs tests/design-system.test.mjs tests/preview-integration.test.mjs`; `node --experimental-default-type=module --test tests/foundation.test.mjs`. Browser runners use the existing Playwright tool; no dependency was added to CI. Serve repository root at localhost:8765 for those evidence scripts, or serve `main/` and open `/_preview.html` for normal manual review.

Limits: Chromium emulation and text scaling are not physical-device, screen-reader or native browser-menu zoom certification. 320 CSS px supplies the 400%-reflow-equivalent width; 200% text scaling is explicitly separate from native zoom. Safari/Firefox, real virtual keyboards, assistive technology and multilingual content remain. Contrast sampling is not a complete accessibility audit. Static reference actions report their demonstration status; they do not establish real response management, auth or publishing.

## Next approval gate

Review and merge this bounded PR only when satisfied. No staging/main promotion is performed. The authoritative system's next screen sequence remains builder → local runner → forms/dashboard/settings, each separately authorized and branched from updated develop. Keep reliable save receipts, dirty routing, strict schemas, missing-form behavior, existing localStorage formats and regression tests intact. Backend and real response-table functionality remain separately authorized work.

Viva: aliases translate old role names to the approved tokens only on the preview; scoped classes opt individual specimens into new rendering. Theme changes DOM state only, and the dialog is a demonstration. To explain coexistence, show the iframe fixture's identical legacy computed styles and the CI boundary tests. Small exercise: add a long helper sentence to the preview, then verify both themes at 320 px without altering a shared application stylesheet.
