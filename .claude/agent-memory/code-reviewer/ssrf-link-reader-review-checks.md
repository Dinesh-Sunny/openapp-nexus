---
name: ssrf-link-reader-review-checks
description: Review checks for URL-fetching agents (read-link/profile) - SSRF TOCTOU, missed ranges, model-controlled citation URLs, contract casing drift
metadata:
  type: project
---
Recurring hazards seen in S1 read-link review (2026-12-19):
- SSRF guard that does dns.lookup() then global fetch() re-resolves: DNS-rebinding TOCTOU. Require pinned lookup (undici Agent connect.lookup) or request-filtering-agent; check per redirect hop.
- Hand-rolled IP lists miss 100.64/10 (CGNAT, Alibaba metadata 100.100.100.200), 64:ff9b::/96 NAT64, 2002::/16 6to4, ::a.b.c.d compat (URL serialises to ::7f00:1), multicast/reserved. Prefer ipaddr.js range().
- zod v4 z.url() accepts javascript: URLs (verified). Model-emitted source.url must be overwritten with the fetched page URL server-side, and UI links go through safeHref.
- Only source.quote gets verbatim-checked; array values (proof quotes) slip through unverified.
- events.ts hand-typed instead of Schema<"X"> from schema.gen.ts -> openapi snake_case vs code camelCase drift undetected by tsc. Always diff enum casing.
- Branch based before the AGENTS.md strict-rules commit shows the section as "deleted" in two-dot diff; check merge-base before flagging.
**How to apply:** any route that fetches user-supplied URLs or renders model citations.
