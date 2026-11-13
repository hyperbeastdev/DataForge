# Foundation Reliability — review handoff

Scope: persistence acknowledgements, field/schema validation, navigation integrity, and regression coverage. Astra’s review in the project chat and the repository audit supplied the defect list; the canonical blueprint is unchanged. No data migration or key/record-format change is performed. Existing stored values are not rewritten on load.

## Behavior and code

- `storage.js`: record/settings writes return a value only after successful persistence. Failed form writes do not delete associated responses. A failed response cleanup triggers best-effort form rollback and reports failure. Reads tolerate blocked access; writes refuse to replace malformed JSON or an invalid top-level storage shape. Reset reports failure rather than always claiming success.
- `field-rules.js`, `schema.js`, `validation.js`: shared field-configuration validation rejects unsafe/duplicate IDs, unsupported types, invalid options and constraints. Answers reject non-finite/invalid numbers, step mismatches (relative to min or zero), impossible or out-of-range dates, unsupported value types and unknown answer keys. All eight field types and built-in template schemas remain supported. An existing step constraint now actually applies; values previously accepted by the incomplete validator may be rejected. Existing records remain untouched.
- `navigation.js`, `app.js`: a single transition confirms before committing URL/selection/render changes. Same-destination navigation does not reload the builder. A confirmation in progress cannot be replaced by a second destination. Cancellation restores the committed URL without rerendering. Both in-app links and hash/back/forward events use the guard. Confirmed discard clears before-unload dirty state.
- `builder.js`, `form-runner.js`: missing forms no longer select or create unrelated forms. Invalid schemas fail closed before rendering. An invalid legacy schema is retained in storage but may need explicit repair before it can be opened; the existing JSON backup remains available. Navigation callers in `dashboard.js` and `forms-list.js` no longer mutate selection before confirmation.

## Validation

Run `node --experimental-default-type=module --test tests/foundation.test.mjs` for eight application regression tests. They cover successful and failed writes, retained prior data, blocked reads, corrupt JSON, settings/reset failure, eight field types/templates, invalid constraints/answers, unknown IDs, cancellation/same-route/accepted transitions, rapid requests, and missing builder IDs without data creation. The existing Repository validation Actions job now runs these tests as well as the five tooling tests and four static checks.

Isolated browser checks additionally exercised dirty form-switch cancellation, direct hash-change cancellation, missing form without creation, and submission quota failure preserving answers followed by successful retry. These checks used synthetic browser storage, separate from the owner’s browser data. Expected injected errors were distinguished from the existing missing-favicon error.

## Limitations and review

localStorage offers neither multi-key transactions nor cross-tab concurrency control. Rollback after partial deletion is best effort; reset can partially complete if access changes mid-operation. Corrupt storage is preserved, not repaired automatically. Static validation and these regressions do not constitute complete responsive/accessibility coverage or every browser/history scenario. Regex/pattern question configuration is outside the existing builder controls and is not introduced here.

For a viva: the record returned by a write is an acknowledgement, not just a constructed JavaScript object. Validation checks both the question definition and its answer. Navigation prepares a destination first and commits only after consent; cancelling must leave the current draft object intact. No framework or backend is needed to enforce these invariants.

The fix branch is submitted through a PR into develop. Leave the PR unmerged for owner review; no staging/main promotion is authorized.
