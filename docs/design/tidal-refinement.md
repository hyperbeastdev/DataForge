# Tidal Index — refinement 02

Status: **A selected provisionally by the owner; refinement awaiting approval for production integration.** Continue PR #8 on `design/foundation-directions`. PR #7 remains a prerequisite; nothing is merged. Blueprint v2, `main/`, storage formats and application tests remain unchanged.

Open [the revised gallery](../../design/explorations/refinement.html): 36 full-page captures and interactive examples across builder/respondent/responses, standard/long/error content, light/dark and desktop/mobile. The original 24 comparison captures remain historical evidence; Fieldbook's live direction remains a contrasting reference.

## What changed and why

- **Less vertical chrome:** removed the owner breadcrumb and repeated section title; one operational form title replaces repeated title blocks. Builder content starts roughly 120 px earlier in the desktop study. The question-sheet title is replaced by a quiet questionnaire reference. Review controls remain outside the proposed product UI.
- **Identity through structure:** retain ocean ink/teal, the geometric F, numbered question index and selection edge. A short baseline under the mark and consistent aligned rules reinforce the question-to-record identity. No gradients, decorative cards or borrowed Fieldbook serif system.
- **Type hierarchy:** stronger compact workspace title; 15 px editable settings; question labels carry the emphasis, while reference numbers/types recede. Long labels wrap in the outline, question and settings. System fonts remain provisional: no font dependencies were installed and cross-platform metrics still need review.
- **Connected editing:** selecting a question from its outline or canvas updates the selected edge, settings number, field type, label, required state and help. Label/help edits update the temporary canvas and outline; choice-option edits update the sample question. A blank label exposes an associated inline error. These are isolated view interactions, not the application schema validator.
- **Explicit preview mode:** both builder Preview entry points enter the same in-place mode. The canvas presents native answer inputs, while settings are disabled and question selection is paused. Returning restores edited question content and clears preview answers. This demonstrates an interaction contract; it does not save drafts or submit responses. Navigating to another study still resets temporary edits.
- **Respondent focus:** replace the broad invitation headline with the actual form title and shorten introductory content. The form column says “Your details” rather than repeating the title. Long-content mode includes realistic access information; error mode retains an invalid email alongside its associated message.
- **Record reading:** replace promotional response heading with “Responses,” keep the form context, widen detail to 320 px, allow long names to wrap, and show a long access note in the stress example. Empty/loading/error study states remain explicit. Import/export are disabled; all records are fictional.
- **Failure truth:** builder error mode shows a persistent failed-save illustration with the draft retained; response error mode distinguishes unavailable records from an empty dataset. Nothing claims a successful backend operation.

## Critique and skills

Applied the existing `design:design-critique` framework to hierarchy, usability, consistency and accessibility. The earlier upstream review of Impeccable, UI UX Pro Max and Hallmark remains in [the foundation review](foundation-review.md). Impeccable's targeted critique/adapt/harden concepts fit the next review, but its launcher/hooks/context generation need review before installation. Pro Max's Tailwind defaults remain unsuitable as an automatic stack choice. Hallmark's custom identity critique is useful as a contrasting lens; its theme/hero workflow should not drive the workspace. No new skills, dependencies, binaries or external services were installed.

Fieldbook contributed the question “can this feel more like considered work?” rather than a palette/type transplant. This revision stays a sans-serif ocean-teal instrument. Its originality depends on a coherent editor-to-record vocabulary and excellent states; a small logo treatment alone cannot establish a brand.

## Verification

- 90 isolated Chromium layout cases: 2 themes × 3 screens × 3 content states × 5 viewports (320×740, 390×844, 768×1024, 1024×768, 1440×1000). No page-width overflow or uncaught page errors. Measurements in `design/explorations/qa-refinement.json`.
- 14 targeted interaction assertions across light/dark mobile: settings selection, outline edit synchronization, empty-label error, native preview controls, disabled settings during preview, draft retention after return and untouched localStorage. These are browser-tool checks, not installed CI tests.
- Existing repository validation and validator tests must pass on the updated PR. Static asset validation covers `main/`; the separate study references/captures need their own check.

## Remaining judgment and limitations

The component work is still a prototype: save/reorder/duplicate/add actions are illustrative, no application validation contract is replaced, and preview answers intentionally disappear on exit. Dynamic label editing is text-only and does not interpolate user text as HTML. The outline is a navigation aid, not a production drag-and-drop or complete keyboard editor. Production must preserve PR #7's reliable navigation and acknowledgement semantics.

Need owner review of the compact heading, editing/preview boundary, type weight and long-content density. The mobile builder still requires panel switching; assess task efficiency with representative users. Real Safari/Firefox, screen readers, physical touch/keyboard, 200% text and 400% reflow, forced colors and multilingual text remain unverified. System-font variance remains. A's phone table retains contained horizontal scrolling; a compact record-list alternative remains a future design decision.

No production integration is authorized. After approval, record the final design decision, resolve PR #7 independently, then start bounded implementation from updated develop with its regressions intact.
