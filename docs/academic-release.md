# Academic release — implementation and presentation handoff

Implemented on `feature/academic-release`, initially based on develop `8774947`. PR #21 was owner-merged during release preparation as `b3497e0` (13 November 2026, 13:05 UTC). That develop history is merged into this feature branch; the approved dashboard baseline and new release composition are reconciled. The release PR remains unmerged. No staging/main promotion, deployment connection or repository visibility change was performed.

## What works

Eight searchable, category-filtered templates offer detached Preview, Use template and Explore example. Eight protected example forms each have 40 fictional submissions: 320 deterministic records. The catalogue covers all eight existing field types. A template or editable example copy receives a new local form ID and zero responses. Existing forms and records are retained.

Dashboard shows honest example/local totals, source-controlled activity and latest records, recent forms with direct actions, and template starting points. Insights filters by form/source/UTC submission date, shows dated activity, numeric statistics, rating and choice distributions. Chart values can be inspected by pointer, touch or keyboard; arrow keys move between bars, with one tab stop per chart. The activity chart can focus an exact date bucket; the forms chart can open a form's summaries. Every chart retains a native data table. Short state transitions respect reduced motion.

Responses exports its current form/source/search selection across all pages. The scope/count is shown before download. CSV includes historical column identities, provenance, UTF-8 BOM, quoted cells and formula shielding. CSV is one-way export, not import. Settings JSON backup remains local-only; unreadable storage refuses export rather than producing an empty-success backup. Reset removes local data/preferences, retains bundled examples and reports failures.

All eight examples are explicitly fictional. Their dates are fixed (17 October–13 November 2026); the all-time default remains useful after those dates. New submissions use the visitor's actual browser clock. No account, cloud sync, authentication, cross-device collection, XLSX, predictive analytics or AI feature is implemented.

## Architecture and data integrity

| Boundary | Responsibility |
| --- | --- |
| `template-catalog.js` | Eight native schema definitions, 5–7 purposeful fields each. |
| `example-data.js` | Frozen v1 forms/records, deterministic data and reserved identifiers. No randomness, network or seeding write. |
| `workspace-data.js` | Read-through merge of immutable assets and checked local snapshots. ID conflicts are excluded and reported; provenance is in memory. |
| `storage.js`, `forms-workspace-data.js` | Local-only mutations. Reject bundled form/sample record IDs. Checked record snapshots detect changes before writes. |
| `runner-submission.js`, `field-rules.js` | Existing validation and acknowledged writes; new records additionally snapshot optional validation rules inside existing `fieldMeta`. Existing records are not rewritten. |
| `response-data.js` | Readable records, original submitted field metadata, filters, explicit invalid-group reporting and safe deletion. |
| `insights-data.js` | Pure aggregation, date bucketing and independent historical-definition grouping. Empty answers never become zero. |
| `csv-export.js` | Form-scoped historical column identities and spreadsheet-safe escaping. |
| `release-ui.js` | Small native DOM/chart renderer with readable values, keyboard controls and tables. |
| `templates-view.js`, `insights-view.js`, `dashboard.js` | Presentation and user actions. Tidal semantic tokens; no alternate CSS framework. |

Existing `dataforge_forms`, `dataforge_records`, `dataforge_settings` keys and top-level record format remain. Baseline examples are never copied into these keys. Local responses to examples use the existing record map under the example's stable form ID. This means a new browser gets identical examples without syncing any visitor's answers. Form IDs and `fieldMeta` govern associations, not labels or array positions.

Historical labels/types/rules that differ are summarized separately. Unknown types remain inspectable but are excluded from typed calculations. Legacy choice metadata without options uses observed categories; a rating without its original bounds does not invent a 1–5 scale. Numeric values include genuine zero; invalid, missing and absent answers have separate counts. Dates, emails and text identifiers have no meaningless sum/average.

Mutation helpers fail closed on malformed targeted groups and reserved IDs. Examples remain readable when localStorage is blocked/corrupt, with an explicit local-data warning. There is no destructive normalization on read. Future example revisions must retain existing v1 identities/data for local responses linked to them; adding a version must not discard an older referenced schema or duplicate the v1 baseline.

## Verification evidence

- 72 Node tests passed: existing foundation/builder/runner/forms/theme/responses/design/landing/validator tests plus 15 academic-release tests. New data/calculation tests run in the existing `Repository validation` Actions job.
- All 8 schemas and 320 generated records pass actual application validators.
- Fixed expense fixture: 40 records, sum INR 8,920, average INR 223. Tests independently assert these constants, missing values, zero, invalid values, historical changes, legacy scale handling, CSV edge cases and cross-form column identity.
- Chromium: submitted all eight forms using native controls, required failure, simulated quota failure/retry, preserved answers, storage acknowledgement, reload, independent second-browser isolation.
- Chromium: example protection; local delete/cancel; template search/preview/Escape focus return; template creation and failure/retry; builder save/preview; runner submission; Insights; real downloaded CSV containing all 320 examples despite pagination.
- Chromium: malformed and blocked storage feedback with examples still readable; reset/cancel leaves examples intact. Tests use isolated contexts and do not change the owner's browser records.
- Four screens (Dashboard, Templates, Insights, Responses), both themes, viewports 1440×1000, 768×1024, 390×844, 320×720 and 844×390: no document horizontal overflow and exactly one active route.
- Chart interaction suite covers keyboard arrows/Enter, pointer/tap selection, exact date/form drill-down, invalid date ranges, 200% text enlargement, 320px reflow and reduced-motion rendering. Existing contrast-budget tests pass for the reused Tidal tokens.

Browser harnesses and actual captures: [evidence and rerun instructions](../design/academic-release/README.md). Screenshots demonstrate rendered results, not a claim of screen-reader or cross-browser certification. CI result is recorded on the release PR; do not infer it from local tests.

## Presentation sequence (about 5 minutes)

1. Open the deployed URL in a fresh browser profile. Say: “These are 320 fictional examples shipped with this frontend. New answers remain on this device.” Show Dashboard's 8 forms / 320 examples / 0 local responses.
2. Hover/focus an activity bar. Switch Examples → On this device to show an honest empty local state. Return to All responses.
3. Open Templates. Search **expense**; Preview it and close. Explore example → show the INR 8,920 sum and INR 223 average. Inspect the category distribution, select a date bucket, then Reset filters.
4. Return to Templates → **Use template**. Rename it “My presentation expenses”, save the draft, and Preview it. Preview answers are detached and never create records.
5. Open Forms → Fill locally on the copy. Submit empty to demonstrate required errors. Enter amount **250**, category **Food**, date **2026-11-13**, payment **UPI**, and optional note “Presentation example”. Submit once; wait for the saved receipt.
6. Open Responses for this copy. Inspect the record and its submitted metadata. Open Insights for the copy: 1 response, sum/average 250; change source to Examples to show zero, then return to All.
7. Export this form's response from Responses. Explain that filtered export covers all matching pages and labels local/example provenance. Open the file in a spreadsheet if available; do not edit the original browser record through Excel.
8. Open a second browser/profile on the SAME deployment URL. It shows the same 8 protected forms/320 examples and none of the first browser's new form or submission. This demonstrates bundled assets plus browser isolation, not synchronization.
9. Close with architecture and limitations. Each teammate describes their actual contribution. Do not claim generated fictional records are real survey results.

Use a fresh profile for repeatable counts; do not reset an owner's working browser for the demonstration. Use a second browser, not just a new tab, because tabs in one profile/origin share localStorage.

## Viva notes

- **Why schema-driven?** One field definition determines the editor controls, respondent control and validation rules. A template is just a reusable schema.
- **Why localStorage?** Faculty requires frontend-only. We serialize browser-owned data as JSON; it survives reload but is tied to an origin/profile and can be cleared or blocked.
- **Why same examples everywhere?** They are deterministic application assets. The shared reader overlays local records without storing the examples again.
- **What makes examples protected?** Frozen bundled data plus reserved-ID checks in mutations and unavailable destructive UI. This is accidental-edit protection, not security against someone editing their own browser/source.
- **Why historical metadata?** Changing today's field label/options must not reinterpret yesterday's answer. Records snapshot field definitions; older incomplete metadata is disclosed.
- **How are insights calculated?** Filter readable records, partition by submitted definition, exclude invalid/empty values, then reduce numeric values or count categories. Tables expose chart data.
- **Why no chart framework?** The implemented charts need only counts, bars, selection and tables. Native DOM controls reuse our tokens and keyboard model. Shadcn's React/Tailwind setup conflicts with this release's stack; Chart.js is a possible later dependency if chart complexity justifies it.
- **Why acknowledge writes?** A visually completed form is not a saved record. Failure retains answers and enables retry; success follows storage acknowledgement.
- **Why escape CSV?** Quoted fields preserve commas/newlines/quotes; an apostrophe guards formula-looking spreadsheet cells. Display and export never evaluate submitted text as HTML/code.

## Remaining limits and release gates

- PR #21 is merged; owner must review this release before merging. Promote reviewed develop → staging → main using PRs and successful `Repository validation`.
- localStorage is not transactional across forms/records and has no compare-and-swap. Record writes detect pre-write conflicts but another tab can still race. Form operations use synchronous checked snapshots; multi-key delete/reset may partially fail. Preserve browser data, take a local backup, use one editing tab and investigate failure messages rather than promising rollback.
- JSON backup is export-only; no automated restore/import workflow is supplied. Extremely large or externally edited numeric JSON may not round-trip exactly through JavaScript numbers; keep original bytes for forensic recovery.
- Historical data without original rules cannot prove former validation constraints. Unknown metadata is not guessed. Insights are descriptive, not statistical inference or verified attendance/payment data.
- Test coverage is Chromium tooling, not physical mobile/Safari/Firefox/screen-reader certification. Complete those smoke checks on staging and verify CSV in the evaluator's spreadsheet application.
- Private/incognito storage may disappear when closed. Same deployment on different origins (localhost, preview, production) has different local data. Backend security, synchronization and offline asset caching are not provided.
- Bundled examples are public fictional content once deployed. User responses stay local, but this is not encrypted storage or an authentication boundary. Do not use sensitive real personal data for the presentation.

## Static Vercel preparation (approval required to connect/deploy)

Use the existing repository and promotion workflow:

| Setting | Prepared value |
| --- | --- |
| Repository | `hyperbeastdev/DataForge` (currently private) |
| Production branch | `main` |
| Root Directory | `main` |
| Framework preset | Other |
| Build Command | Disabled/empty; no build step |
| Install Command | Disabled/empty; no dependencies to install |
| Output Directory | `.` (the selected root) |
| Environment variables | None |
| Entry points | `/` → `index.html`; `/app.html#dashboard` → workspace |

Settings follow the [Vercel static build guidance](https://vercel.com/docs/builds/configure-a-build), checked on 13 November 2026. Hash routes require no catch-all server rewrite. All fonts/runtime assets are local. No deployment API, Vercel linkage, production setting, token or environment file is added by this PR. Before production approval, verify staging: asset loads, direct `/app.html#fill?id=df_example_v1_campus_event`, two fresh contexts, save/reload/export, storage failures, keyboard/theme/mobile, and no real data in screenshots. After owner-approved promotion, repeat against the actual deployment URL.

## Faculty submission checklist

The supplied rubric allocates 15 marks to functionality/UI, 10 to viva and 5 to video. Prepare a concise video demonstrating actual working flows above; record each member's real contribution. The supplied faculty workbook must keep its existing format.

Still required from the owner/team: team name, course code, member registration numbers/names, approved deployed URL and video URL. Evaluator repository access requires owner-approved visibility change or explicit access. Do not fabricate these values or upload to UMS until supplied and each link is verified in an unauthenticated/evaluator context. No workbook with invented values was produced.
