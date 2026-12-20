# Studio shell, brand and motion system

Audience: anyone changing the public pages, the Studio shell, or UI motion.

## Provenance (disclosure)

The first draft of this work was authored by the Desktop chat (outside Claude Code) on 20 Dec 2026 and left uncommitted on `main`.
It was adopted on the studio shell brand feature branch by the foreman session (`nexus claude`), reviewed by a fresh reviewer against the repo rules and `docs/design/`, fixed for High findings, checked with `pnpm check`, and committed.

## What changed

- Studio home (`src/components/shell/studio-home/`): Spaces row, goal banner, Playbooks/Creators discovery under the composer.
- Shell (`AppShell`, `HomeThread`, `SharedComposer`): Agentbase metrics, logo, plain Space switcher variant, composer toolbar slot and chips.
- Brand tokens in `src/app/globals.css`: `.brand` scope (public pages: light, blue primary, ink, paper, pink highlight) and brand blue as the dark theme primary. Tokens mirror to `DESIGN.md`.
- Motion system in `src/app/globals.css`: `motion-*` utilities backed by motion tokens; all respect `prefers-reduced-motion`.
- Brand assets in `public/brand/` and favicon `src/app/icon.svg`.
- `pnpm db:reset` (`src/db/reset.ts`): clears user data and demo creators, keeps sourced playbooks; asks for the database host to confirm.
