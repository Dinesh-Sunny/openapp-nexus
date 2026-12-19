---
paths:
  - "src/**"
---
<!-- last-verified: 2026-12-19 -->
# Structure

- Full target tree and rules: `docs/architecture/structure.md`. Read it before adding files or moving them.
- Route handlers mirror the contract path exactly and stay thin; pages live in `(app)/` (Agentbase shell) or `(public)/`.
- One module per concern in `src/lib/`; per-agent code lives in its feature; features expose only their `index.ts`.
- DB schema is split by domain under `src/db/schema/`; only `src/db/` declares tables; queries live in the owning feature.
- Vendored/generated files (shadcn ui components, assistant-ui elements, schema.gen.ts, drizzle/, DESIGN.md) are never hand-edited.
- Design values only from tokens in globals.css. UI→API calls go through the generated openapi-fetch client (src/lib/api/client.ts), never hand-written fetch wrappers.
- Misplaced file = High in review.
