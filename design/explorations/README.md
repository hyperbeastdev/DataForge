# Design studies — review only

Start with [index.html](index.html). Open directly from disk, or from the repository root run:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory .
```

Then visit `http://127.0.0.1:8765/design/explorations/`. There is no build, package installation, remote font or backend requirement. Serve only on localhost for review. Nothing in `main/` imports these files.

## Contents and scope

- `explore.html`, `study.css`, `study.js`: two responsive directions, three study views, two themes. Query parameters: `direction=tidal|fieldbook`, `view=builder|respondent|responses`, `theme=light|dark`. Unknown values safely fall back to the default study.
- `index.html`: review gallery with 24 screenshot links and live-study links.
- `captures/`: full-page Chromium desktop (1440×1000 viewport) and phone (390×844 viewport) captures for every combination. Image height follows page content.
- `qa-results.json`: measured geometry and browser error/external-request results.
- `qa-interactions.json`: observed interaction assertions, not an installed application test suite.
- [Decision review](../../docs/design/foundation-review.md) and [system proposal](../../docs/design/system-proposal.md).

All content is fictional, including five response records, names, dates and organiser context. There is no authentication, publishing, collection, analytics or import/export service. The primary button in the builder explains that it is an illustration; respondent submission and portability controls are disabled. Editing visible controls changes only the DOM for the current page. Theme choice is a URL parameter. No localStorage/sessionStorage access, app import, network write or new runtime dependency is used.

Prototype navigation and presentation are not intended to replace the application router or domain model. An outline click scrolls to a sample question; the inspector deliberately illustrates question 03. The existing app's eight field types are listed, but no new form-schema creation is implemented. Settings/option/reorder/duplicate controls report their unconnected status. These limitations are visible and intentional, not a claim of functional completeness.

## Review tasks

1. Compare A and B's builder at laptop width. Notice outline, selected question, editing location, explicit save and control density.
2. Resize to phone. Use Outline/Canvas/Settings and check whether the editing task is understandable. On a 1024 px A builder, use Question settings at the canvas footer to replace the outline with settings. This is a contextual two-column sketch, not a modal drawer implementation.
3. Open Respondent concept. Toggle theme; expand session/privacy context on phone; select a session; type an invalid email and show the labelled error example. The study does not actually validate or submit the input.
4. Open Response workspace concept. Select another fictional record; inspect Records/Empty/Loading/Load error examples. None performs a network request. Compare A's tabular scanning with B's ledger reading. In A on phone the table intentionally scrolls within its own labelled region.
5. Read the design-system and architecture trade-offs before choosing. Approving a direction does not approve backend work, framework migration or new product capabilities.

## Verification performed — 6 November 2026

- **96 geometry cases**: 2 directions × 2 themes × 3 views × 8 viewports: 320×740, 375×812, 390×844, 844×390, 768×1024, 1024×768, 1440×1000, 1920×1080. No page-width overflow, uncaught page errors or external requests in those runs. Builder visible-panel counts recorded per case.
- **27 interaction assertions**: mobile panel isolation, honest save notice, error association/input retention, disabled submission, fictional detail selection, empty/loading/error/ready states, theme switching, zero local/session storage writes and all 24 gallery images decoding successfully.
- Key opaque contrast pairs calculated from the study CSS; exact reported pairs are in the system proposal. This is not a full automated or manual accessibility certification.
- Captures visually reviewed across both directions, desktop/phone and light/dark. Main app reviewed separately using isolated synthetic browser data; original source and normal user browser data unchanged.
- Existing repository syntax/assets/whitespace/prohibited-file checks and **five validator tests passed locally**. A separate HTML reference scan resolved **66 prototype/gallery references** with no missing files. The repository asset validator's scope remains `main/`; do not interpret its pass as coverage of every study asset or dynamic URL.
- PR #7's **eight Foundation Reliability tests passed again in a temporary archive of its exact branch**, separate from this checkout. This does not merge those changes or claim that develop contains them. `main/`, existing tooling and workflow files have no diff from develop in this design PR.

The geometry runner used an isolated Playwright Chromium context, loaded each URL at its target viewport, recorded `document.documentElement.scrollWidth` against `innerWidth`, captured full-page images at 390/1440 and monitored `pageerror` plus requests. Interaction assertions used roles/selectors in the live DOM. To reproduce, follow the matrix above and the review tasks; JSON files record observations, not a self-running CI browser test. No Playwright package was added to the repository.

One initial gallery check ran before lazy-loaded thumbnails decoded; it was rerun after explicit image decoding and passed. A first attempt to write QA JSON from the browser tool's sandbox failed because dynamic Node imports were unavailable; capture work completed, and measurements were rerun and saved through the permitted file tool. These were harness issues, not silently ignored product passes.

Still untested: Safari/Firefox, real touch devices/virtual keyboards, assistive technology, 200% text/400% zoom, forced colors, multilingual/very long data, low-end-device performance and representative-user task completion. No user study has selected a direction. Prototype controls do not establish application behavior correctness.

## Preservation and merge policy

Branch from develop; PR into develop only; no promotion or merge in this phase. PR #7 remains independent. The studies do not include its source changes, so any later production redesign must start from a develop containing the reviewed reliability changes, retain its tests and rerun them. Never copy prototype routing or synthetic responses into the working app.

## Refinement 02

A is now provisionally selected. Review [refinement.html](refinement.html) and [the refinement handoff](../../docs/design/tidal-refinement.md). `tidal-refinement.js/css` apply only to A; the original captures remain available. There are 36 new `r2-*` captures and 90 new geometry observations. The earlier note that the inspector only illustrates question 03 applies to the first study: the refined A inspector now follows selection. Preview mode uses temporary native inputs, pauses editing, and restores draft labels on return. No data is persisted.
