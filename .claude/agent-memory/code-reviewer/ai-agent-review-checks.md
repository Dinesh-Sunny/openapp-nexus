---
name: ai-agent-review-checks
description: Verified ag_ui_langgraph 0.0.46 / langgraph-checkpoint-postgres 3.1.2 / langfuse 4.x / Vercel OIDC traps; check before approving any python/api agent, AG-UI proxy, or AI Gateway change
metadata:
  type: project
---

First seen reviewing feat/ai-backend (2026-10-03).

- `LangGraphAgent(emit_raw_events=True)` is the default: every LangGraph event (system prompt, ls_model_name, provider response_metadata) streams to the browser as RAW and as `raw_event` on other events. Pass `emit_raw_events=False`.
- ag_ui_langgraph `prepare_stream`: `stream_input = {**forwarded_props, **payload_input}`; `input.state` and client `messages` (system/assistant/tool roles) merge into graph state. Never derive identity or authz from graph state.
- `forwarded_props.node_name` drives `aupdate_state(as_node=...)` on the caller's thread; resume via `input.resume` or `forwardedProps.command.resume`.
- AsyncPostgresSaver `_cursor` holds `self.lock` (one asyncio.Lock) even with a pool, so checkpoint I/O is serialized per process. It also captures `asyncio.get_running_loop()` at construction.
- Langfuse `get_client().flush()` is sync (`force_flush` plus queue joins); calling it in an async path blocks the event loop.
- Vercel OIDC: in Functions the token comes in the `x-vercel-oidc-token` request header, NOT a runtime env var (vercel.com/docs/oidc); env exists only in builds/`vercel env pull`. TTL 2 h, so don't bake it into cached models.
- @ag-ui/client `onRunFinalized` fires in rxjs finalize, after the HTTP stream closes. Any post-run server work (titles) delays it and keeps the composer busy.

**Why:** all of these pass unit tests; they only show up on the wire, under concurrency, or in a deployed environment.
**How to apply:** grep the installed `.venv/.../ag_ui_langgraph/agent.py` and the Vercel docs before signing off. See [[observability-review-checks]], [[ratelimit-review-checks]].
- Embedding fallback (local hash/offline vectors) stored in pgvector without an embedding_model column: once the real key works, query vectors and stored vectors are in different spaces and nobody notices. Ask for per-row model plus filter or forced re-embed. (S2 playbooks, 2026-12-19)
- "Golden" tests that replay a fixture's recorded output through a pure mapper and compare to the same fixture's expected order are tautological. Check that the test runs real code (fallback or ranker) on the fixture inputs and cross-checks seed data. (S2, 2026-12-19)

## Approval gates (S3 findings)
- A digest recomputed from the same row it is checked against is a no-op; the digest must bind the exact set/costs the owner saw (taskId:cost pairs) and be re-verified against live rows at consume.
- Expiry shown in UI must be enforced in the conditional UPDATE (`WHERE expires_at > now`), not only by an in-memory store.
- `Idempotency-Key` checked for presence but never stored = not idempotent; retries can double a budget cap. Check existing waiting approvals + lock the parent row.
- By-id reads/updates must be scoped by the current Space, not looked up by id alone.

## Cross-entity flows (S4 findings)
- List endpoints for a sub-entity (e.g. provider jobs via matches) must still filter by the current Space; filtering only on the child id leaks other Spaces.
- Approval digest must pin every entity the consume acts on (matchId, providerId, taskId) and the consume must re-load that exact row under lock; "current offered match" lookup is ambiguous after re-offers.
- Partial cleanup before insert + unique index = 500 on retry after decline; exclude terminal rows from candidates or upsert.
- State machines: decline must only apply to the offered state; otherwise two offers can be open and decide picks randomly.
- Audit decidedBy must be the actual decider, not a simulated party id.

- Tool outputs bypass untrusted wrapping (S5 checker, 2026-12-19): the prompt wraps brief/caption in markers, but a read-only `get_brief` tool returns the same party-controlled text raw, and the system prompt tells the model to call it. Wrap tool results too, or drop the redundant tools.

## Space routing (space-router findings)
- New by-id write routes must bind to the cookie-backed current Space (spaceId === current.id), not just load the id sent; ETags are guessable integers.
- Closing-tag strips (replaceAll of one marker) are bypassable by nested tags and mixed case; escape < > or use random per-request markers.
- Idempotency replay must filter by scopeId too, or cross-Space data leaks on key reuse; concurrent same-key inserts need onConflictDoNothing + re-read.
- In-memory rate limits are per-instance; serverless needs a DB-backed cap for anything that creates rows or spends model credits.
- Resolver prompt summaries must filter isPrivate + status and be ordered, or private/unreviewed notes reach the model.
