# data-architect memory

<!--
  Persistent memory for the "data-architect" subagent (frontmatter: memory: project).
  Committed so the team shares what the agent learns. Claude Code loads the start of this file
  into the subagent's context, so keep it short. Use one line per entry and link detail files.
-->

## Data map
- Postgres only (local Docker). No schema, tables, or migration tool yet: first schema ticket fills this map
- When the first migration lands: record schema location, migration directory, and generate/apply commands here

## Choosing a store
- Relational table by default. Sparse or per-tenant shapes: `jsonb` column
- Ephemeral keys, counters, rate limits: not Postgres; ask before adding a store
- Personal data: add to export and erasure once those flows exist

## Conventions
- Internal PKs `uuidv7()`; `gen_random_uuid()` for user-visible or secret ids. Timestamps `timestamp with time zone`
- Every FK and frequent filter indexed
- Vectors HNSW only. Slow statement: `set_config('statement_timeout', ..., true)` in its transaction

## Commands
- Local psql: via the project's Docker Postgres service (wire `pnpm db:up` when package.json lands)

## Known pitfalls
- Pooled `DATABASE_URL` (PgBouncer transaction mode): no LISTEN/NOTIFY, session locks, `SET`, temp tables
- Recursive CTEs with `UNION ALL` + `CYCLE` enumerate paths, not nodes; dedupe with `UNION` on (node, depth)
- More DB traps found in review: .claude/agent-memory/code-reviewer/db-review-checks.md
