---
description: Build one restaurant demo end to end and report QA
argument-hint: <slug>
---
For restaurant `$ARGUMENTS`:
1. Run the pipeline (import if missing → fetch → parse → build) using the project's pnpm commands.
2. Open `content/restaurants/$ARGUMENTS/review.md`, list the flagged menu items, and suggest `brand.json` fixes (don't apply them without asking).
3. Run `pnpm qa $ARGUMENTS` and report the Lighthouse, axe and e2e results against the constitution budgets.
4. Confirm that the demo banner, noindex and no-POST checks pass.
5. Print the local preview URL and the deploy path, and update the Demos row in `docs/status/progress.md`.
