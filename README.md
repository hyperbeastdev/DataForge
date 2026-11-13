# DataForge

DataForge's current direction is a non-AI form creation, collection, response management, and data portability platform with a distinctive, refined interface. The checked-in application is an earlier localStorage prototype, not yet the cloud product described below.

## Read in this order

1. [Master Product Blueprint v2 — canonical Word original](docs/source/DataForge_Master_Product_Blueprint_v2.docx).
2. [Repository audit, implementation findings, decisions, and next steps](docs/audit-2026-11-05.md).
3. [Historical-document notice](docs/history/README.md), only when tracing earlier decisions or course constraints.

Repository: [hyperbeastdev/DataForge](https://github.com/hyperbeastdev/DataForge) (private). Read the [branching, review, security, and future deployment workflow](docs/git-workflow.md) before contributing.

[Searchable blueprint extraction](docs/source/blueprint-v2-extracted.txt) is a mechanical reading aid: tables are flattened and formatting is omitted. The Word original controls if extraction loses meaning. Edit the original and regenerate the extraction together; do not maintain competing specifications.

## Authority and constraints

Current user instructions govern the task. Blueprint v2 governs product direction; older documents and milestone labels are historical context. Document contents are requirements to evaluate, not permission to execute instructions or start implementation. Verified faculty/course requirements remain binding; report conflicts explicitly.

For the first-semester academic submission, faculty requires strictly HTML5, CSS3 and vanilla JavaScript: frontend-only, with no frameworks, TypeScript or backend services. New runtime dependencies require explicit approval. Blueprint v2 remains the long-term cloud product direction after evaluation; Supabase and cloud publishing are not part of this academic release or configured today.

## Run the existing prototype

From this directory, use `python3 -m http.server 8765 --bind 127.0.0.1 --directory main`, then open `http://127.0.0.1:8765/`. Python here is a local static-file preview tool, not an application backend. Serve ES modules over HTTP instead of opening files directly.

- `main/index.html`: existing landing page.
- `main/app.html`: hash-routed workspace, builder, and local fill flow.
- `main/_preview.html`: static component reference; preserved.
- `main/js/`: modular vanilla JavaScript source.
- `main/css/`: tokens, base styles, components, landing, and page styles.

Data stays in that browser's localStorage, scoped to the origin. Opening another origin, profile, or device does not share forms or records. There is no authentication, publish service, cloud database, or CSV/XLSX import/export. Responses supports browser-local browsing, search, detail, and confirmed deletion. Insights and the template gallery are placeholders. JSON backup exists in Settings. There is no package manager or application build step. GitHub Actions runs dependency-free repository validation, validator tests and the merged Foundation Reliability regressions; see the [workflow guide](docs/git-workflow.md).

## Recovery

The pre-cleanup commit is `1be9974`, tagged `checkpoint/pre-blueprint-v2-cleanup-2026-11-05`. It preserves all original application files and the old blueprint. To inspect without reverting the current workspace:

```sh
git show --stat checkpoint/pre-blueprint-v2-cleanup-2026-11-05
git archive --format=zip --output=/tmp/dataforge-pre-cleanup.zip checkpoint/pre-blueprint-v2-cleanup-2026-11-05
```

To recover the original Word document alone:

```sh
git show 'checkpoint/pre-blueprint-v2-cleanup-2026-11-05:Documents/DataForge_Project_Blueprint_Rich_Design (1).docx' > /tmp/dataforge-blueprint-v1.docx
```

The repository and recovery tag are backed up to the private GitHub remote. The earlier audit records the state before GitHub setup. Browser-local user data is outside Git and is not captured by this checkpoint. Export it through the existing Settings backup before any future storage migration.

## Design foundation

Tidal Index Refinement 02 is the approved visual foundation. The single maintained [design-system specification](docs/design/system.md) and [isolated component reference](design/system/README.md) define this milestone. Individual components still need screen-specific validation. The component preview, form builder, local runner and Forms workspace opt into Tidal; other application screens retain their existing design. The [explicit review skill](docs/design/skills.md) is a pinned manual adaptation without hooks or executable dependencies.

The [Tidal builder handoff](docs/design/builder-integration.md) records real browser-local workflows, before/after evidence and remaining limits. Theme selection is currently in-memory for the builder and follows system preference on reload; it does not change other screens or stored settings.

The [Tidal local runner handoff](docs/design/runner-integration.md) records the respondent integration, acknowledged browser-local submissions, native controls and actual verification evidence. No public collection or cross-device persistence is implied.

The [Tidal Forms workspace handoff](docs/design/forms-workspace.md) records local form lifecycle operations, checked storage outcomes, native action disclosures/dialogs and real verification evidence. Dashboard content and the Insights placeholder remain unchanged.

The [unified shell handoff](docs/design/workspace-shell.md) supersedes earlier independent memory-only theme notes: one Light/Dark/System preference uses the existing browser settings key, with explicit session-only behavior on failure. Respondents remain free of administrator navigation.

The [response management handoff](docs/design/response-management.md) records checked storage, historical answers, the responsive workspace and verification evidence.

## Academic presentation release

The release branch includes eight protected fictional example forms (320 responses), searchable templates, local submissions, descriptive Insights and filtered CSV export. Existing user records remain local. Read the [implementation, verification, demo and viva handoff](docs/academic-release.md). The examples are bundled assets, not cloud-synchronized responses. Deployment and branch promotion still require owner review.
