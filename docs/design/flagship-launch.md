# Flagship launch — follow one answer

13 November 2026. Bounded landing implementation on `design/flagship-launch`, based on `develop` at `6ce6296` (including PR #15). Remote develop was checked against that exact SHA before submission. This is an implementation handoff, not a replacement for [the authoritative design system](system.md). Owner review is required before merge, promotion or deployment.

## Creative decision

Three directions were compared before implementation:

| Concept | Originality and narrative | Usability | Feasibility and performance | Fit to shipped product |
| --- | --- | --- | --- | --- |
| Continuous transformation | One question expands into a form and resolves into a record on a pinned timeline; strong visual continuity | Scrubbing and pinned stages risk hiding context, particularly with large text or short screens | Requires extensive choreography, responsive geometry and static fallback work | A recreated UI risks implying live collection or unsupported transitions |
| Editorial workspace tour | Large, alternating screen spreads with task annotations; strongest overview, less distinctive narrative | Easily scanned; ordinary page navigation | Simple and robust, low runtime cost | Accurate, but can become a collection of disconnected feature screenshots |
| Follow one answer — selected | “Preferred session” becomes “Afternoon,” then appears in a saved response; one concrete thread connects every image | Native scrolling and direct chapter links; no locked sequence | Real captures, responsive details, short bounded motion, no dependency | Demonstrates the existing local workflow and makes the record itself memorable |

The selected direction uses an editorial scale for the opening, a ruled chapter index, an ocean-ink specimen panel, and the same field/answer through Builder → Fill locally → Responses. It concentrates on one actual task instead of listing speculative features. Desktop shows contextual screens; phones receive readable detail captures. Each image links to its full desktop capture. All images are explicitly described as captures with example data.

Typography retains the system-font approach. Avenir Next, Segoe UI and Arial use the host's installed fonts; there is no font download, bundled font licence or remote dependency. Display scale and tracking are landing-specific. Teal/action/ink treatments follow Tidal; the light canvas has a slightly warmer editorial tint. A small landing-only mark is proposed for owner review; the application wordmark is unchanged.

## Motion storyboard

| Stage | Trigger and motion | Meaning and fallback |
| --- | --- | --- |
| Opening | Two headline lines settle by .22em over 500ms, second starts 80ms later | Establishes question → record reading order; content is visible throughout |
| Answer specimen | A 480ms rule connects the real dropdown capture to its recorded value, followed by a 350ms text settle | Links the chosen answer to the saved value; this is a narrative annotation, not a simulated submission |
| Build | Entering the central viewport band draws a 320ms horizontal trace around the configured question/options | Shows where the field is configured |
| Fill | A 320ms vertical trace identifies that field's selected answer | Distinguishes entering a value from editing its definition |
| Review | A 320ms horizontal trace identifies the historical question/answer row | Resolves the same value into a structured record |
| Chapter navigation | Sticky native anchors and a labelled active stage; static in short viewports | Visitor controls pace and can skip freely; keyboard works without custom handlers |
| Closing | Static “Start with a question” and working app link | Resolves the story into a concrete next action without another animated reveal |

Traces play once per visit. There is no scroll-event render loop, forced delay, autoplay carousel or hijacked scrolling. Reduced-motion disables opening motion and trace animations; changes to that preference cancel an active trace. Without JavaScript the complete narrative, screenshots, chapter anchors and app links remain usable. The application itself still requires JavaScript.

## Actual product material

`main/media/launch/` contains JPEG captures and the proposed SVG mark. No artificial response UI or third-party asset is used. The desktop sequence was captured at 1440×850 from this branch's unchanged application:

1. Create **Fieldwork registration**, edit its description and add Name, required Preferred session (Morning / Afternoon / Either session), and Access notes.
2. Save the draft. Open Preview, enter a temporary answer, and verify that it does not create `dataforge_records`.
3. Open the saved local runner. Enter synthetic Name **Sam Lee**, session **Afternoon**, notes **Step-free route if available.** Submit and wait for the saved acknowledgement.
4. Open the stored record in Responses and verify the same answer.

Mobile respondent and record details were recaptured at 390×844 in a separate disposable browser context, with the same synthetic field labels/values. The form fixture for that recapture was created through the real schema/storage modules, then filled and submitted through the actual UI. IDs/timestamps therefore differ from the desktop example. The builder phone image is a crop of the genuine desktop inspector. None of these screenshots is an interactive input.

Screenshots retain their captured light theme even on the dark landing page. They show merged develop, not the owner's unpublished theme-button/runner/focus changes. Ports have independent browser storage; no owner data was copied into the preview origin.

## Manual Impeccable critique

Explicitly invoked `$dataforge-impeccable` against this landing page. Strengths retained: a specific answer connects the entire story; local-only claims are visible; restrained ruled structure and direct app entry; no invented customers, dashboards or statistics.

Substantiated corrections made during review:

- Replaced the initial illustrative hero control with a genuine application capture to keep the product claim verifiable.
- Replaced unreadably scaled mobile respondent/record images with native mobile detail captures. Full screens remain available via named links.
- Eased display tracking to improve word shapes at the large headline size.
- Added chapter navigation that stays available during normal-height browsing, without occupying short landscape viewports.
- Fixed header overflow found at 200% text enlargement by allowing the masthead to wrap; chapter links wrap too.
- Kept all narration and still images available without animation, JavaScript or IntersectionObserver.

DataForge manual Impeccable adaptation; single-context review; upstream detector and independent sub-agent assessments not run.

## Verification and evidence

[Browser assertions](../../design/flagship-launch/evidence/browser-checks.json) record **55 passing checks** across 18 theme/viewport combinations in Chromium **157.0.8103.51**. Tested widths: 320, 390, 430, 768, 844 (short landscape), 1024, 1280, 1440 and 1920. Both themes passed page overflow, image decoding, skip-link focus, native chapter navigation, reduced motion, 200% text reflow and forced-colors focus checks. All static links resolved; the main CTA reached the real Dashboard. No console/page errors or failed resources were observed. The landing left localStorage empty in a fresh browser context.

Measured foreground/background contrast:

| Pair | Light | Dark |
| --- | --- | --- |
| Primary text / canvas | 12.45:1 | 14.04:1 |
| Secondary text / canvas | 5.51:1 | 8.64:1 |
| Button label / action | 6.31:1 | 8.75:1 |
| Focus / canvas | 5.82:1 | 8.60:1 |
| Specimen accent / surface | 8.62:1 | 8.62:1 |

A separate desktop observation recorded zero layout shift and no tasks over 50ms during initial image loading, theme changes and the first chapter transition. The real trace animation was inspected: 320ms clip-path reveal. This is a limited local measurement, not a mobile frame-rate or production performance certification. Page CSS/JS is small; all six JPEGs together occupy approximately 276 KiB on disk. No network font, framework, runtime package, analytics or external service was added.

Evidence:

- [Before, desktop](../../design/flagship-launch/evidence/before-1440.png)
- [Light desktop](../../design/flagship-launch/evidence/light-1440.png) / [dark desktop](../../design/flagship-launch/evidence/dark-1440.png)
- [Light phone](../../design/flagship-launch/evidence/light-390.png) / [dark phone](../../design/flagship-launch/evidence/dark-390.png)
- [Short actual browser walkthrough](../../design/flagship-launch/evidence/walkthrough.webm)

Run the static site from the repository root:

```sh
python3 -m http.server 8770 --bind 127.0.0.1 --directory main
```

Open `http://127.0.0.1:8770/`. The [browser verifier](../../design/flagship-launch/verify-browser.js) runs through the existing Playwright tool using its `code` argument. Adjust its evidence output path for another checkout. No browser dependency is installed by this project. Browser evidence is tool-assisted and is not part of GitHub Actions.

Automated commands:

```sh
node scripts/validate.mjs syntax
node scripts/validate.mjs assets
node scripts/validate.mjs whitespace
node scripts/validate.mjs prohibited
node --experimental-default-type=module --test tests/*.test.mjs scripts/validate.test.mjs
```

**53 tests passed**, including three new progressive-enhancement regressions for chapter selection/revisiting, dynamic reduced-motion cancellation, and unavailable IntersectionObserver. Existing reliability, builder, runner, Forms, theme, Responses and design tests are retained. The established Actions job additionally runs the new landing tests under the same `Repository validation` check name. Actual remote result is reported on the submitted PR; local passes alone do not establish CI success.

## Architecture and release limits

Only the landing HTML/CSS, new landing enhancement module/media, tests, evidence and CI test invocation change. `app.html`, application controllers, validation, routes, schema and storage code are untouched. The landing stylesheet loads only on `index.html`, so its reset and composition cannot leak into workspace screens. Its theme follows the OS; it does not read or overwrite the application's saved preference. Global preference alignment can be reviewed separately if wanted.

Open release risks remain explicit:

- The separate audit's storage read-failure overwrite risk and incomplete-backup-success risk are **unresolved by this PR**. Repair and verify them in the independent release-fix workstream before public academic deployment.
- A local success demonstration is not proof of persistence safety in all failure paths. Existing storage tests do not cover every browser failure/concurrency case.
- Safari, Firefox, physical phones, screen-reader speech output, native 400% browser zoom and constrained-hardware animation have not been tested here. 320px reflow and 200% CSS text enlargement are partial evidence, not native zoom certification.
- Image text does not enlarge independently of the image. HTML narration carries the essential meaning; full captures are linked. Updating product UI requires deliberately recapturing this material.
- The landing's system theme may differ from an explicit theme saved inside the app. No settings migration or app-wide theme change was made.
- Owner approval of the page and small proposed mark is outstanding. Nothing is merged, promoted, deployed or publicly published by this task.

## Four-minute presentation film

Use the actual workflow, with this opening and visual thread as chapter structure:

- **0:00–0:20** — “From question to record.” State browser-local academic scope; identify the one example field.
- **0:20–1:15** — Create/edit the form in Builder, configure the dropdown, save, and show detached Preview.
- **1:15–2:10** — Fill locally; show a required-field error, correct it, and submit only after validation.
- **2:10–3:10** — Locate the actual saved response, search/filter and inspect complete answers. Keep “Afternoon” as the continuity cue.
- **3:10–3:40** — Explain schema/validation/storage boundaries and the faculty-approved vanilla stack. State local-only limitations plainly.
- **3:40–4:00** — Return to the title/closing CTA and summarize what was actually demonstrated.

Reuse the chapter numerals, teal trace, real captures and measured typography. Capture the live demonstration after the independent release fixes; do not edit around persistence errors or portray screenshots as functioning controls.
