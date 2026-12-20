# code-reviewer memory

<!--
  Persistent memory for the "code-reviewer" subagent (frontmatter: memory: project).
  Committed so the team shares what the agent learns. Claude Code loads the start of this file
  into the subagent's context, so keep it short. Use one line per entry and link detail files.
-->

## Recurring patterns
- <!-- e.g. "Date handling: always use utils/date.ts, not raw Date parsing" -->

## Known pitfalls
- Hook gates/regex linters fail silently (unanchored slash grep, sticky Stop state, Path.match `**`, multi-line JSX). See [hook-and-linter-pitfalls.md](hook-and-linter-pitfalls.md)

## Known pitfalls
- Approval gates: own-row digest no-op, SQL expiry, by-id unscoped, decline/expiry dead-ends, cross-kind void. See [approval-gate-review-checks.md](approval-gate-review-checks.md)

## Detail files
- [db-review-checks.md](db-review-checks.md): pool timeouts, lifespan leaks, preview migrations, CTE blowup, jsonpath silent, checked-out client crash, role defaults
- [next-react-form-review-checks.md](next-react-form-review-checks.md): form auto-reset, __proto__ param lookups, error.tsx retry/layout gap, focus loss
- [review-false-positive-traps.md](review-false-positive-traps.md) — inbox [promoted] semantics, Next SEO via build output, regex m-flag CRLF, rtk-mangled biome output
- [Rate-limit review checks](ratelimit-review-checks.md) — Upstash signal/retry/error-log semantics, INCR no-TTL lockout, IPv6 keys
- [Observability review checks](observability-review-checks.md) — Sentry span-attribute and PostHog session-entry leak paths, server consent
- [AI agent review checks](ai-agent-review-checks.md) — AG-UI raw events leak prompt, client state/forwarded_props into graph, OIDC header not env, sync flush
- [Site rewrite hazards](review_site_rewrite_hazards.md) — [site] host-rewrite pitfalls: OG URLs, prefix shadowing, default fallback, indexability
- [SSRF/link-reader checks](ssrf-link-reader-review-checks.md) — DNS TOCTOU, missed ranges, z.url javascript:, contract casing drift
- [Approval-gate review checks](approval-gate-review-checks.md) — replayable consumed-gate, denylist fail-open, loop runId mismatch, formatter-mangled adapters
- [Design-system review checks](design-system-review-checks.md) — scope vs portals, brand blue contrast, motion specificity, stale fetch, hand-rolled tabs
