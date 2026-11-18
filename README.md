# Restaurant Demo Site Factory

Generates private, bilingual concept ordering websites for standalone restaurants to use as sales demos.

**Start here:** open `PROMPT.md` and paste the kickoff prompt into `claude` run from this folder.

| File | Purpose |
|---|---|
| `PROMPT.md` | Kickoff prompt + resume prompt for Claude Code |
| `CLAUDE.md` | Agent rules: SDD loop, commands, paths |
| `specs/constitution.md` | Non-negotiable principles |
| `specs/001-demo-site-factory/` | spec (what/why) → plan (how) → tasks (checklist with gates) |
| `docs/status/progress.md` | Live status board, the place to monitor progress |
| `docs/status/decisions.md` | ADR log |
| `docs/status/session-log.md` | One entry per working session |
| `.claude/commands/` | `/status`, `/next-task`, `/new-spec`, `/demo` |
| `data/raw/restomenu_restaurants.csv` | 453 restaurants (338 tagged standalone, 308 of them in Québec) |
| `data/leads.csv` | Pitch tracker (one row per slug) |
