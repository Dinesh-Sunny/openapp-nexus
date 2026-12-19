# openapp-nexus

Openapp: brands fund campaigns, verified people post them, agents do the busywork.

## Setup

```sh
pnpm install
cp .env.example .env   # fill FIREWORKS_API_KEY
pnpm db:up             # local Postgres 17 + pgvector in Docker
pnpm db:migrate
pnpm db:seed           # demo London café Space
pnpm dev
```

In production `DATABASE_URL` points at hosted Neon Postgres 17 (London); migrations use `DATABASE_URL_UNPOOLED` (direct).

## Scripts

| Task                              | Command                                                                |
| --------------------------------- | ---------------------------------------------------------------------- |
| Dev server                        | `pnpm dev`                                                             |
| Build                             | `pnpm build`                                                           |
| Lint / format                     | `pnpm lint` · `pnpm format`                                            |
| Type-check                        | `pnpm typecheck`                                                       |
| Test                              | `pnpm test`                                                            |
| Everything                        | `pnpm check`                                                           |
| Contract types                    | `pnpm api:generate`                                                    |
| DB up / generate / migrate / seed | `pnpm db:up` · `pnpm db:generate` · `pnpm db:migrate` · `pnpm db:seed` |

## Dependencies

- `next`, `react`, `react-dom`: single-app Next.js 16 App Router.
- `drizzle-orm`, `drizzle-kit`, `postgres`: typed schema, migrations, postgres.js pooled client.
- `deepagents`, `langchain`, `@langchain/core`, `@langchain/langgraph`, `@langchain/openai`: four deep agents over the goal-loop interfaces, `ChatOpenAI` pointed at Fireworks.
- `zod`: tool and structured-response schemas.
- `tailwindcss`, `@tailwindcss/postcss`: styling; shadcn/ui init deps (`cn`, `class-variance-authority`, `lucide-react`, `tw-animate-css`, `@base-ui/react`, `shadcn`).
- `typescript`, `@types/*`, `@biomejs/biome`, `openapi-typescript`: types, lint/format, contract type generation.

## Coding agent & model

Built with Claude Code in a Nexus session. Model setting: Fireworks Nexus Auto; per-step Fireworks model ids live in `src/lib/ai/models.ts`.
