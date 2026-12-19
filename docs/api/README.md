# Openapp API contract

For anyone building against or changing the Openapp app API (`https://openapp.ai/api`).

- `openapi.yaml`: OpenAPI 3.1, version 0.6.0. 105 operations, 63 schemas, 20 webhooks (events).
- `.spectral.yaml`: lint rules for the house decisions (kebab-case paths, camelCase fields and query params, snake_case enums, problem+json errors, discriminator mappings, no `allOf` chains, `...At` date-times).

## Source of truth

The contract is designed in the Claude Doc "Openapp - API contract" (https://claude.ai/artifact/Q93fHH7zJh5L5qkqTUNvCp), which also holds the conventions, object rules and error catalogue. `openapi.yaml` is generated from it. Change the doc first, regenerate, then lint. Do not hand-edit `openapi.yaml`.

It traces to the domain model v0.9 (https://claude.ai/artifact/PRknwUeLQuWzjwh9JrhD8G) and passed the API design checklist audit (https://claude.ai/artifact/UKMwLHDJ6MXjPdf4keKarn).

## Generator rules

- `security`: every operation takes the `session` cookie; `agentToken` only where the Who column names an agent (never `decideApproval`, `approveAndPay` or any owner-only call).
- PATCH bodies use `<Schema>Patch` (writable fields, none required) as `application/merge-patch+json`.
- Errors: GET lists 400, 401, 403, 404, 429, 500; writes add 409 and 422; `If-Match` calls add 412 and 428; calls with a body add 415.

## Check it

```sh
npx -y @stoplight/spectral-cli@6 lint docs/api/openapi.yaml --ruleset docs/api/.spectral.yaml
npx -y @redocly/cli@latest lint docs/api/openapi.yaml --extends=minimal
```

## TypeScript types

Generated into `src/lib/api/schema.gen.ts` and imported from `src/lib/api/index.ts` (`Schema<"Goal">`, `RequestBody<"createGoal">`, `SuccessBody<"getGoal">`, `Problem`). After changing `openapi.yaml`:

```sh
pnpm api:generate && pnpm typecheck
```
