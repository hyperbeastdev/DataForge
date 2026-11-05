# Proposed DataForge design system

Status: **unapproved**. Companion to [foundation review](foundation-review.md), not a replacement for Blueprint v2. Values below describe the design studies and a proposed reusable contract; none is wired into the working application.

## Token hierarchy

Keep three levels: primitive scales → semantic roles → rare component-specific roles. Views should use semantic roles rather than raw palette values. Do not encode `white`, `gray-500`, `teal-card` or a theme name in a component's public API. Existing `--color-*` names can initially alias new roles to avoid a broad refactor.

| Semantic role | Tidal light / dark | Fieldbook light / dark |
| --- | --- | --- |
| Canvas | `#F1F5F4` / `#102126` | `#F3EFE6` / `#24211E` |
| Surface | `#FFFFFF` / `#172C31` | `#FAF7F0` / `#2C2823` |
| Subtle surface | `#E8EEEC` / `#20393E` | `#EBE4D6` / `#38322B` |
| Text primary | `#152F35` / `#E6EEEB` | `#302C27` / `#F2E8D8` |
| Text secondary | `#53686B` / `#ADBFBB` | `#716456` / `#C4B6A3` |
| Decorative divider | `#CBD6D2` / `#3B5356` | `#D2C7B6` / `#554A3E` |
| Control boundary | `#728883` / `#829C9B` | `#8D7B66` / `#A89985` |
| Action / selected edge | `#096B6B` / `#8BD5C5` | `#8F3C29` / `#E9B18E` |
| Text on action | `#FFFFFF` / `#102C2D` | `#FFF8F0` / `#302318` |
| Selection surface | `#E0EFEA` / `#24433F` | `#F0E0D1` / `#45352B` |
| Danger text | `#A4352C` / `#FFA99C` | `#9C2929` / `#FFAEA3` |
| Focus | `#005EAB` / `#8EBEFA` | `#205FA1` / `#A9CAFF` |

Add separate success, warning and information text/icon/surface roles when building the component state sheet. Do not reuse brand teal for every success or red for every warning. Each status needs text plus a distinct icon/shape. Candidate semantic hues: green success, ochre warning, blue information, red danger, adapted independently for dark mode. Final values must pass the same pairwise tests; they are not yet approved tokens.

Calculated contrast, in order Tidal light / Tidal dark / Fieldbook light / Fieldbook dark:

- Primary text on surface: **14.09 / 12.35 / 12.95 / 12.06**.
- Secondary text on surface: **5.90 / 7.60 / 5.36 / 7.36**.
- Action label on action: **6.31 / 8.75 / 7.00 / 8.08**.
- Control boundary on surface: **3.77 / 4.98 / 3.81 / 5.27**.

These are exact opaque token-pair calculations rounded for reporting, not a full rendered accessibility audit. Check selected, hover, focus, error, overlay and disabled combinations independently. Decorative separators intentionally have lower contrast and cannot be the only control boundary.

## Typography, space and geometry

- Body 15–16 px, respondent inputs 16 px, labels 14–16 px, metadata normally ≥12 px; never hide necessary instructions in microtype. Use relative units and validate 200% text scaling. Titles 28–36 px in workspace; B's editorial titles may reach 44–58 px in the study, but long names must wrap without dominating the task.
- Sans line height 1.5, prose 1.6–1.7, headings 1.1–1.25. Body measure around 45–70 characters; respondent form width roughly 560–680 px. Tabular numerals for counts/times; mono only for short references. No blanket uppercase/tracking or arbitrary bolding.
- Space scale: 4, 8, 12, 16, 24, 32, 48, 64 px; 20 only for a demonstrated rhythm need. Phone gutters 16–24, desktop 24–48. Allocate space by relationship: label→control tighter than question→question.
- Control height ≥44 px for primary/touch targets; desktop compact variant must retain adequate spacing. Radius A: 4/6/8; B: 0/2/4. Pills only for genuinely compact state labels, not every button.
- Borders normally 1 px; 2 px for selected state/important dividing rule; focus outline 3 px + 3 px offset. Use a two-color focus treatment where varied backgrounds require it. No shadows on every panel; one restrained overlay shadow with a clear surface boundary is enough.
- Motion proposal: 100–140 ms state feedback, 160–200 ms panel transition, ease-out with no overshoot. Animate opacity/transform only when it explains continuity. Reduced motion removes spatial transitions and shimmer. No spring bounce, count-up metrics, looping glow or optimistic success animation.
- Layer scale: base 0, sticky 10, popover 20, modal 30, essential announcement 40. A tooltip must not obscure the focused control; escape/return-focus semantics outrank visual effects.

## Component and state contracts

| Component | Required behavior and states |
| --- | --- |
| Button / icon button | Primary, secondary, quiet, danger; default/hover/focus/pressed/disabled/busy. One primary action per task region. Busy retains width and announces work; successful text only after acknowledgement. Icon-only controls need accessible names and ≥44 px hit areas. |
| Text, number, date, textarea, select | Visible label, optional required marker explained once, hint, value, error, disabled/read-only states. Native elements first. `aria-describedby` links help/errors; `aria-invalid` follows validation. Error does not erase input. Textareas resize; dates explain expected format where needed. |
| Radio / checkbox / rating | Group with fieldset/legend or equivalent semantics; full label is clickable. Selection uses shape/text as well as color. Preserve rating keyboard behavior and all current validators; test name/role/value. No visual-only stars. |
| Builder question | Default/selected/focused/invalid; separate field identity from display label. Add/duplicate/delete/reorder commands remain domain operations. Move up/down remains available. Selection changes settings, not persistent data. Explicit draft save stays separate from future publish. |
| Panel navigation | Phone single panel with active state; tablet contextual pane; desktop regions. Preserve selected question/draft/scroll. Choose honest buttons with `aria-pressed`, or implement full tabs keyboard semantics; do not add `role=tab` alone. |
| Form list item | Name, concise description/status, last edited, working actions. No invented “Published” flag. Search/no-match state differs from zero forms. More menu must work by keyboard/touch, not hover. |
| Table and record detail | Semantic headers/caption; sort buttons announce direction; selectable rows use an explicit control. Label pagination and selection scope. Allow table-region scroll while page reflows; test phone list alternative. Stable IDs and field/version meaning remain independent from display labels. Null, blank, zero and false must not collapse to the same display value. |
| Search / filters | Visible scope, clear applied filters, clear/reset, loading/error/no match. Keep stale results distinguishable during a request; do not reorder under the pointer without intent. Debounce only where measurement justifies it. |
| Dialog / drawer / popover | Focus entry, keyboard escape policy, contained focus for modals, inert background, return focus, short-height scrolling. Destructive confirmation names the affected form/record count and what survives; never promise undo without recovery. |
| Inline alert / toast | Persistent inline outcome for failed save/submission and recovery. Toast is supplementary, not the only evidence. No success toast before storage receipt. Nonurgent status is polite; urgent errors are announced once. |
| Empty / no results | Explain the absence and offer the appropriate next action. A storage/read error is not “No forms yet.” No confetti or random illustrations needed. |
| Loading / pending | Reserve geometry; honest text after an appropriate delay; `aria-busy` where relevant. Preserve useful previous content and input. Skeletons do not imply a guaranteed row count; no infinite spinner without retry/error. |
| Invalid / missing / unavailable | Distinguish bad schema, missing form, inaccessible storage and future permission/session errors. #7's blocked invalid schema remains blocked. Offer existing backup/recovery where valid; never silently create a replacement form. |
| Success / closed | A receipt appears only after confirmed persistence; state its scope. Future closed/unpublished forms explain unavailability without exposing owner/response data. A visual study receipt must always say it is an illustration. |
| Import/export | Future only: destination, sheet, mapping, validation report, scope and explicit confirmation. Distinguish all/filtered/selected export. Preserve Unicode, identifiers, date/timezone and historical schema meaning. Failure is recoverable; formula-injection handling and limits are architecture requirements. |

Icon proposal: one coherent 20 px grid, 1.5–1.75 px stroke, consistent optical size. Reuse reviewed existing inline SVGs first. A future icon package requires licence/size/course review; do not add a React icon dependency. Icons supplement useful verbs, especially on destructive actions.

## Accessibility and visual QA gate

Target **WCAG 2.2 AA**, with the project's stronger 44 px touch goal. AA normal-text contrast is 4.5:1 (large text 3:1); pointer targets have a 24 px minimum with exceptions, so 44 px is a design standard rather than a claim about the AA threshold. [Contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [target guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

Test at 320 CSS px equivalent reflow, including 400% zoom from 1280; two-dimensional tables can have a contained scroll region, but labels and surrounding controls still reflow. Test 200% text enlargement separately. [Reflow guidance](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

For every changed surface: both themes; phone/landscape/tablet/laptop/large-screen matrix; keyboard path; visible unclipped focus; screen-reader labels/errors; reduced motion; long content; empty/loading/error/success; storage failure and unsaved navigation. Include a screenshot at the same viewport/content/theme as the baseline, not a flattering crop with different data.

On later adoption, create a component state sheet and versioned visual goldens in the approved system. Automate deterministic screenshots using synthetic fixtures, pinned browser/font conditions and explicit tolerances; review diffs, never auto-accept. CI's current static checks and validator tests remain mandatory but do not certify visual or application correctness. Use browser tooling already available for reviews; assess dependencies before adding a test package to the repository.

Unresolved: direction, exact typeface distribution, dense-table phone presentation, selected-question editing model, theme preference storage and system-default behavior. The study's theme is a URL parameter, not a new persisted setting. Any future theme preference must use a compatible settings addition rather than clearing existing data.
