# Flagship launch — scroll-directed form to record

13 November 2026. Revision 03 on `design/flagship-launch`, PR #16, based on `develop` at `6ce6296` including PR #15. [Tidal Index](system.md) remains the authoritative design system. This handoff describes the landing implementation, not a new product specification. Owner approval is required before merge/promotion/deployment.

## Resolved creative direction

Three concepts were compared initially: a continuous transforming interface, an editorial screenshot tour, and following one specific answer. The initial implementation selected the last concept but relied on screenshots and rectangle traces. Owner feedback rejected the weak motion and enlarged raster panel. Revision 02 combines that concrete answer narrative with a continuous **scroll-directed HTML scene**. The approved task explicitly authorizes the illustration; no application screen is changed.

| Concept | Narrative/originality | Usability | Feasibility/performance | Actual product fit |
| --- | --- | --- | --- | --- |
| Continuous transformation | Strongest continuity between creation, filling and record | Needs alternatives to pinned scroll and careful short-screen behavior | More geometry/state verification; achievable with native DOM and transforms | Must clearly label the illustration and never fake a real storage acknowledgement |
| Editorial screenshot tour | Clear overview, weak cause/effect | Easy to scan and navigate | Simplest runtime | Accurate evidence, but small UI becomes illegible when shrunk |
| Follow one answer | Specific, memorable thread across stages | Understandable without product jargon | Small, deterministic presentation state | Demonstrates shipped local workflows with synthetic examples |

The final direction carries **Sam Lee → Afternoon → Step-free route if available.** through six scenes. Crisp HTML replaces the enlarged image. The hero introduces the workflow typographically; the visitor controls the product demonstration by scrolling or choosing a numbered scene. Real application screenshots remain below as supporting evidence with full-resolution links.

## Six-scene storyboard

| Scroll fraction | Visual progression | Purpose |
| --- | --- | --- |
| 0–.12 / Create | The first question moves into the form | A form begins with a question |
| .13–.31 / Configure | Session and notes fields assemble in order; field-type labels appear | Shows the schema taking shape before answering |
| .32–.46 / Fill | “Sam Lee” is typed according to scroll position; a stationary caret follows the text | Distinguishes respondent entry from configuration |
| .47–.69 / Choose | Session choices open, Afternoon becomes selected, the menu closes, then notes are typed | Shows choice and contextual information in sequence |
| .70–.87 / Submit | The illustrated submit control depresses, feedback appears, then the completion view resolves | Explains submission order without claiming a storage operation occurred |
| .88–1 / Record | The same answer elements travel into record columns; question rows remain stable | Makes the relationship between submitted answers and stored records visible |

The example is labelled **Illustrative demo · nothing saved** throughout. Completion says “Form complete” and “Demonstration”; it never claims this visitor generated a saved record. This page does not validate or submit a form. The real app performs validation and acknowledged local persistence independently.

Normal scrolling remains browser-controlled. There is no wheel/touch cancellation, smooth-scroll interception, autoplay timeline or forced waiting. Reversing scroll reconstructs earlier states deterministically. Six native buttons provide direct access, keyboard operation, active-step semantics and a polite announcement only on explicit selection. The page never steals focus while scrolling.

The scene pins only when its measured height fits inside the viewport with clearance. Short landscape and enlarged content use normal flow and the scene buttons. Reduced-motion uses complete, discrete states with no pinning or transforms; changing that setting during use takes effect immediately. Without JavaScript, controls are hidden and a complete visible ordered transcript accompanies the static example and real screenshots.

## Implementation boundaries

- `main/index.html`: semantic page, labelled illustrative scene, transcript, actual screenshot links and existing app CTAs.
- `main/css/landing.css`: landing-only Tidal typography, system light/dark palette, adaptive layout, component illustration and restrained opening motion. It is never loaded by `app.html`.
- `main/js/landing-story.js`: pure scroll-position-to-presentation model. No DOM, application modules, storage or submission calls.
- `main/js/landing.js`: updates only the presentation. Passive scroll events coalesce through one animation frame. Geometry is measured on resize, not read on every scroll frame. ResizeObserver detects text/viewport fit; scene changes preserve row geometry.
- `main/media/launch/`: three real desktop JPEG captures and the proposed small mark. Unused mobile image crops were removed.
- Form IDs, schema, records, localStorage keys, validation, routing and reliability contracts are preserved. Revision 03 additionally integrates the explicitly requested sun/moon control into the existing shared theme controller and runner masthead.

The landing and application now share the existing checked theme preference. With no saved choice, System is the default. Manual toggles save only `dataforge_settings.theme`, preserving other settings; failures apply the appearance only for the session and display retry guidance. Fonts remain installed system fonts (Avenir Next / Segoe UI / Arial); no remote font, framework, runtime dependency or backend was added. The small mark is landing-only and remains subject to owner review.

## Skills and critique

The requested UI UX Pro Max package was absent from the installed skill roots. Its [source guidance](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/6ae86f61f520d6ca229d2f40e070410638c908c5/src/ui-ux-pro-max/templates/base/skill-content.md) was read at revision `6ae86f61f520d6ca229d2f40e070410638c908c5` through GitHub CLI. Relevant checks were applied manually: crisp vector/HTML content, state semantics, light/dark contrast, text enlargement, fixed-content clearance and keyboard alternatives. Its framework-specific packages and generated master-spec workflow were excluded. No package was installed; its catalog CLI/design generator was **not run**.

Local Apple Design guidance informed reversible direct manipulation, immediate feedback and interruption behavior. The project manual Impeccable critique retained Tidal restraint and truthful states. This is not a claim that an upstream detector or independent review ran.

Confirmed corrections:

- Removed the blurred hero capture and screenshot-only motion. Main demonstration text is live HTML and scales with the page.
- Replaced decorative tracing with observable form construction, typing, selection, submission feedback and record transformation.
- Fixed the initial record transition's geometry jump by reserving question-row space and moving answer elements with transforms. The recorded local layout-shift total dropped from approximately .286 to .00035.
- Wrapped the illustrated submit footer after 200% text testing found overflow.
- Kept the short/large-text fallback unpinned and placed scene navigation before the content it controls.
- Retained full static meaning without JavaScript and ensured no demo storage writes.

DataForge manual Impeccable adaptation; single-context review; upstream detector and independent sub-agent assessments not run.

## Verification

**56 Node tests passed**, including six presentation-model tests covering bounded progress, field construction, typing/selection/submission order, reverse scrolling and complete reduced-motion states. Existing Foundation Reliability, Builder, runner, Forms, theme, Responses, design and validator tests are retained. The existing `Repository validation` Actions job runs these landing tests as well.

**189 Chromium browser assertions passed** in Chromium 157.0.8103.51. All six scenes were checked at nine sizes in both themes: 320×740, 390×844, 430×932, 768×1024, 844×390, 1024×768, 1280×800, 1440×900 and 1920×1080. That includes **108 scene/theme/viewport geometry checks**.

Verified through actual browser interactions:

- Scrolling types partial and complete names, reverses/rewinds, opens the session list, selects Afternoon, shows the demonstration receipt and reaches the final record.
- Scene buttons support keyboard selection and preserve focus; the active step is exposed.
- Both themes retain all three final values. Browser-local and session storage remain empty throughout the demonstration.
- 200% text enlargement reflows all six scenes; short views unpin. Both themes retain visible forced-colors focus.
- Reduced-motion preference changes stop transforms and use complete values, with no running animations.
- No-JavaScript transcript, anchors and screenshots remain available; inert scene controls are hidden and placeholder/value overlap is absent.
- All static links resolve; the app CTA opens the real Dashboard. No console/page errors or failed resource responses were observed.

A recorded 12-second desktop scroll sampled 721 frame intervals; p95 was **16.8ms**, with no tasks over 50ms and approximately **.00035 layout shift**. This is one local observation, not a physical-device benchmark or production certification. The recording driver generates scroll input only in the browser test; it is not included in the shipped application.

The retained Tidal text palette measured primary/canvas contrast ≥12.45:1, secondary/canvas ≥5.51:1 and button label/action ≥6.31:1 in the preceding palette verification. The new HTML scene uses the same palette, with real control-boundary colors from the design system.

Evidence:

- [Original landing](../../design/flagship-launch/evidence/before-1440.png) / [rejected screenshot-trace iteration](../../design/flagship-launch/evidence/before-refinement.png)
- [New hero](../../design/flagship-launch/evidence/hero-dark.png)
- [Dark desktop, form](../../design/flagship-launch/evidence/dark-1440.png) / [record](../../design/flagship-launch/evidence/dark-1440-record.png)
- [Light desktop, form](../../design/flagship-launch/evidence/light-1440.png) / [record](../../design/flagship-launch/evidence/light-1440-record.png)
- [Dark phone](../../design/flagship-launch/evidence/dark-390.png) / [light phone](../../design/flagship-launch/evidence/light-390.png)
- [Actual motion recording](../../design/flagship-launch/evidence/walkthrough.webm)
- [Browser assertion results](../../design/flagship-launch/evidence/browser-checks.json) / [rerunnable browser function](../../design/flagship-launch/verify-browser.js)

Run the site with `python3 -m http.server 8770 --bind 127.0.0.1 --directory main`. Pass the browser verifier's contents as `code` to the existing Playwright tool; adjust its evidence path if using a different checkout. No project browser dependency is required. Browser tests are tool-assisted, not run in Actions.

```sh
node scripts/validate.mjs syntax
node scripts/validate.mjs assets
node scripts/validate.mjs whitespace
node scripts/validate.mjs prohibited
node --experimental-default-type=module --test tests/*.test.mjs scripts/validate.test.mjs
```

Actual Actions results for the submitted revision are linked in PR #16. Local tests alone are not CI evidence.

## Real screenshot provenance and reproducible app demonstration

The supporting screenshots were captured from the unchanged merged application at 1440×850 with synthetic data:

1. Create Fieldwork registration; configure Name, required Preferred session (Morning / Afternoon / Either session) and Access notes.
2. Save the draft, open detached Preview and verify preview answers do not create `dataforge_records`.
3. Fill locally with Sam Lee / Afternoon / Step-free route if available. Submit and wait for the storage acknowledgement.
4. Inspect that actual saved record in Responses.

The HTML film is an edited explanatory representation of these capabilities, not the actual application renderer. Actual captures are labelled separately. It intentionally omits developer IDs, precise timestamps and administrative chrome to explain the workflow; it does not claim those simplified layouts are production screens.

## Known limits and release risks

- The independent audit's storage read-failure overwrite and incomplete-backup-success defects remain **release blockers** for a separate fix workstream. This PR neither repairs nor conceals them.
- Safari, Firefox, physical devices, screen-reader speech output, native 400% browser zoom and constrained hardware remain untested. 320px reflow and 200% text sizing are partial evidence, not native zoom certification.
- At short heights/large text, use the numbered controls instead of a pinned scroll sequence. This is a deliberate accessibility fallback.
- A full-page screenshot cannot show the motion: it captures one state and the reserved scroll track. Review the running page or recording.
- The illustrative interface never saves data. Real application screenshots show merged develop, not the owner's unpublished focus/runner/theme-button changes. The separate port 8770 has its own browser storage.
- The existing theme setting is shared by landing and app on the same origin. No settings migration was made.
- Owner visual approval remains outstanding. Nothing is merged, promoted, deployed or made public by this work.

## Four-minute presentation film

Use the actual application for feature claims, with this scene as the introduction and visual continuity:

- 0:00–0:20: opening typography and quick scroll sequence; state browser-local scope.
- 0:20–1:15: create/edit a real form, configure the dropdown, save and show detached Preview.
- 1:15–2:10: fill locally; show a required-field error, correct it and submit after validation.
- 2:10–3:10: locate and inspect the actual saved response. Keep Afternoon as the continuity cue.
- 3:10–3:40: explain schema/validation/storage boundaries and the faculty-approved vanilla stack.
- 3:40–4:00: return to the closing CTA and summarize only demonstrated functionality.

Capture the final live workflow after the independent release fixes. Do not edit around persistence failures or present the landing illustration as a real save.


## Revision 03 — intermediate dropdown and shared theme control

Owner screenshots identified a real intermediate animation defect missed by endpoint checks: transformed question rows each created a stacking context, allowing the later notes row to paint above the earlier dropdown. The open session row now has an explicit higher stacking level, with an opaque menu surface. Notes typing starts after the menu closes. The selected option receives its highlight only after selection.

The earlier local sun/moon work lived on the owner's separate uncommitted branch. Only the reviewed theme module/control was ported; unrelated focus and respondent-layout changes were not imported. Landing, workspace and respondent now use a shared 44px native button with accessible next-action/current-theme text, a 220ms rotating SVG crossfade, and one visible control in each masthead. Workspace Settings → Appearance provides “Follow device theme”. Reduced motion skips the animation and changing the preference cancels an active one. Browser read/write failures remain visible and preserve malformed/unrelated settings. Theme changes preserve entered answers and form/record bytes.

New files include `main/css/theme-control.css` and `design/flagship-launch/verify-refinement.js`. The latter passed **87 targeted assertions**, including 54 intermediate menu states across both themes and three widths; it checks the actual top-painted element where the menu intersects the notes row. The **189** landing assertions still pass. The updated existing workspace workflow passed **39 assertions and 56 route/theme/viewport combinations**, including dirty-navigation cancellation, dialog focus, a real submission, storage failures and retry.

The dashboard entry refinement suppresses the outline on administrator route headings with `tabindex="-1"`. Route focus continues to announce the destination and place the next Tab on a control. Eight Chromium checks passed across light and dark themes for initial entry, Settings navigation, keyboard return and visible control focus. All 56 Node tests passed. Captures are `design/flagship-launch/evidence/dashboard-focus-light.png` and `dashboard-focus-dark.png`.

Evidence: [fixed desktop menu](../../design/flagship-launch/evidence/menu-dark-1440.png), [fixed phone menu](../../design/flagship-launch/evidence/menu-light-390.png), [workspace theme control](../../design/flagship-launch/evidence/workspace-theme.png), [respondent theme control](../../design/flagship-launch/evidence/runner-theme.png), [targeted assertions](../../design/flagship-launch/evidence/refinement-checks.json). The updated motion recording includes the icon transition.

Further polish should prioritize cross-scene spacing/pacing, task-based testing with new users, and physical-device/browser verification. The design is not certified perfect. Adding more effects is not a substitute for those checks. The independent storage/backup release blockers remain unchanged.


The field-focus correction restores the previously approved teal underline from the earlier local focus work across shared native entry controls. Superseded field focus rings were removed from legacy components, builder, and component-preview styles. Buttons, checkboxes and radios retain their keyboard indicators. The shared rule covers typed input variants, textareas and selects. Forced colors uses an inset system Highlight outline.

The walkthrough record-border correction moves the theme-specific control boundary into a palette variable. The former dark selectors overrode the transparent border on `.is-record .demo-input`, leaving editable-looking boxes around submitted values. Record answers now remain borderless in both themes, and reversing to Fill restores the control borders. The existing browser harness adds both assertions at every viewport. All 225 landing assertions, 108 geometry cases and 57 Node tests passed. Four additional browser assertions verified explicit Light/Dark choices against the opposite device preference and reversed navigation with reduced motion. Updated record screenshots and `evidence/record-border-checks.json` contain the evidence.

All 57 Node tests passed, including action-color contrast across five surfaces in both themes. The isolated Chromium field workflow passed 69 assertions across light and dark modes, create-dialog keyboard traversal, desktop/mobile captures, builder and detached preview, invalid submission focus, all eight question types submitting and persisting, Forms/Responses search, component error geometry and forced colors. See `design/flagship-launch/verify-field-focus.js`, `evidence/field-focus-checks.json`, and `evidence/field-focus-{light,dark}-{390,1440}.png`. Browser fixtures were confined to isolated test storage. Safari/Firefox and screen-reader speech output were not tested.
