---
description: Do the next unchecked task using the full SDD loop
---
1. Read CLAUDE.md, `specs/constitution.md`, `docs/status/progress.md` and the active `tasks.md`.
2. Find the first task that is `[ ]` (or the one that is `[~]`). If a 🚦 gate comes before it and is not approved in `progress.md`, STOP and present the gate summary instead.
3. Restate the task, its "Done when", and the relevant acceptance criteria from `spec.md`. If anything is ambiguous, ask before coding.
4. Mark it `[~]`, implement it with tests, and run the relevant checks (lint, typecheck, unit, e2e, qa as applicable).
5. Verify "Done when". Mark `[x]`, update `progress.md`, and commit with message `T0xx: <summary>`.
6. Append to `docs/status/session-log.md`. Report what changed and what's next.
$ARGUMENTS
