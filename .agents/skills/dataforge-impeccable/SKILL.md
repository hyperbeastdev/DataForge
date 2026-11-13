---
name: dataforge-impeccable
description: Explicitly invoked DataForge design critique and evidence review using the pinned manual Impeccable adaptation. Use when requested as $dataforge-impeccable; produces findings without redesigning screens.
---

# DataForge Impeccable review adapter

This is a project-authored, manual adaptation informed by Impeccable `ac0966de466b571d74a18bb2fa3e03a485e4c327`, not the upstream CLI or a claim that its detector ran. Read `docs/design/skills.md` for provenance and the reviewed differences. No scripts, hooks, package installs or binary downloads are part of this skill.

1. Read `docs/design/system.md`, the target source, relevant Foundation Reliability contracts, and the user's scope. Product direction and tokens come only from the approved system; never generate PRODUCT.md, DESIGN.md or another master specification.
2. Inspect a named local screen/component with synthetic data. First judge hierarchy, product specificity, type, selection, task clarity and editing/preview distinction. Record findings before inspecting static/contrast checks to reduce anchoring.
3. Then inspect both themes, narrow/short/wide layouts, keyboard/focus, long content and failure states. Verify contrast and DOM semantics where tools permit. Separate automated measurements, visual judgment, emulation and physical-device evidence. Do not invent test passes or user research.
4. Prioritize verified blockers, then important usability/accessibility issues, then polish. Each finding names a component/file, trigger, user impact and bounded correction. Include strengths worth preserving and remaining untested cases. Do not treat a generic numerical aesthetic score as evidence of quality.
5. Report this provenance: "DataForge manual Impeccable adaptation; single-context review; upstream detector and independent sub-agent assessments not run." Never claim a complete upstream `$impeccable critique`/`audit` run. No delegation is implied by invoking this adapter.
6. Review is read-only unless the user separately authorized a bounded correction. Preserve routing, data formats, validation, persistence acknowledgements and tests. Ask for direction only where necessary; do not infer permission to integrate a screen, merge, deploy or connect services.

Optional targeted lenses: critique for hierarchy; adapt for reflow, orientation and input modality; harden for long/empty/error/loading content. These are manual lenses, not CLI commands. After a correction, repeat the affected checks and report the result without changing visual baselines automatically.
