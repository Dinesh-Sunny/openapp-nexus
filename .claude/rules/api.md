---
paths:
  - "src/app/api/**"
  - "**/route.ts"
  - "src/server/**"
  - "**/actions/**"
---
<!-- last-verified: 2026-12-19 -->
# API / server

- Validate request input at the edge of every handler (see security.md). Cap body size, including chunked bodies without `content-length`.
- Errors: `Response.json({ message }, { status })` with named status constants. Log internal causes with an `[area]` prefix; never return them, secrets, or PII.
- AuthZ check first, before any data access, once auth exists.
- Handlers stay thin; logic lives in `src/lib/` or `src/features/<feature>/`.
- Idempotency for retries on mutating endpoints where clients may retry.
- Rate-limit public and costly endpoints (pick a limiter before first deploy; ask before adding a dependency). A 429 carries `Retry-After`. Paginate list endpoints.
