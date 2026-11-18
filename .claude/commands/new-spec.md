---
description: Start a new feature spec folder following SDD
argument-hint: <NNN-short-name>
---
Create `specs/$ARGUMENTS/` with `spec.md`, `plan.md` and `tasks.md`, modelled on the structure of `specs/001-demo-site-factory/`.
- First, interview me (at most 8 focused questions) about the problem, users, success metrics and scope.
- Write `spec.md` only (what and why, no tech), with `[NEEDS CLARIFICATION]` markers for unknowns. Then STOP for approval.
- After I approve, write `plan.md`, then `tasks.md`, stopping for approval after each.
- Add an ADR to `docs/status/decisions.md` and update `progress.md` so it shows the new active spec.
