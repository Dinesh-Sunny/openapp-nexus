---
paths:
  - "**/migrations/**"
  - "**/schema.*"
  - "**/*.sql"
  - "src/db/**"
---
<!-- last-verified: 2026-12-19 -->
# Database (Postgres)

- Schema changes go through versioned migration files. Never edit applied migrations.
- Migrations must be backward compatible with the currently deployed code (expand → migrate → contract).
- Every foreign key and frequent filter column gets an index. Justify any missing one.
- No destructive migration (drop/rename column/table) without explicit user approval.
- Never point local tooling at production; local Postgres runs in Docker.
- App queries use the pooled `DATABASE_URL`: no LISTEN/NOTIFY, session locks, `SET`, or temp tables there.
- Timeouts are role defaults; never put timeouts or `options` in pooled config or URLs. Raise one per transaction with `set_config(..., true)`.
