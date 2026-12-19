---
name: design-system
description: Our UI design system (Tailwind 4 + shadcn CSS vars, tokens in src/app/globals.css mirrored to DESIGN.md). Use BEFORE planning or building any UI - pages, forms, dialogs, tables, charts, empty states - to cover all states and flows and reuse existing components.
when_to_use: Any new screen, component, layout, or visual change in src/; "design", "build a page", "add a form", "make a dashboard".
paths:
  - "src/**/*.tsx"
---
<!-- last-verified: 2026-12-19 -->
# Design system: Openapp minimal editorial look

Ink on warm surface, serif headings, DM Mono eyebrows, generous whitespace, hairline 1px borders.
No shadows, no gradients. Source of truth: `src/app/globals.css`; `DESIGN.md` mirrors it.

## Before designing (planning)
1. Read `DESIGN.md` for the tokens and rules; map every state, flow, and condition with [ux-states.md](ux-states.md) in the plan.
2. Decide per element: existing `src/components/ui/*` component -> build it ourselves with those components.
3. Keep the page quiet: one primary action, hairline borders and spacing instead of boxes or shadows.

## Implementing
- Compose from `src/components/ui/` (shadcn, vendored). Need another base component? `pnpm dlx shadcn@latest add <name>`.
- Use the tokens and Tailwind scale only: `bg-ink`, `text-muted-foreground`, `border-line`, `font-heading`, `font-sans`, `font-mono uppercase`.
- Icons: lucide only (`lucide-react`). No emoji, no hand-rolled SVG icons.
- Headings: `font-heading` (serif, weight 400, tight tracking). Body inherits `font-sans`. Eyebrows and labels: `font-mono uppercase`.
- Page gutters use `--side` and content width uses `--max`; mobile-first from 360px.
- Never use hex/rgb/oklch literals, Tailwind palette colors (`zinc-500`), arbitrary values (`w-[123px]`), inline style literals, or shadows/gradients.

## Tokens: globals.css ⇄ DESIGN.md mirror
- `src/app/globals.css` is the single source; `DESIGN.md` frontmatter and GENERATED blocks mirror it (`design-tokens.py`).
- Editing globals.css regenerates DESIGN.md automatically via the PostToolUse hook. Hand-editing DESIGN.md tokens is blocked; only prose is editable.
- `pnpm design:tokens` (in `pnpm check`) fails on drift or on any hardcoded design value. Exception: a `design-allow: <reason>` comment on the same line.

## Rules
- Only shadcn components from `src/components/ui/*`. No hand-rolled buttons, inputs, dialogs, cards, or tables.
- Colors only via theme tokens (`bg-primary`, `text-muted-foreground`, `border`, `chart-*`). No hex, rgb, or arbitrary color values.
- Reserve `primary` for the next action; decorative surfaces stay quieter than the CTA beside them.
- Cards follow Card -> CardHeader (CardTitle, CardDescription) -> CardContent -> CardFooter.
- `components/ui/` is vendored: don't edit it. Update with `shadcn add <name> --overwrite`.
- Before calling UI work done: run `pnpm design:tokens`, check every ux-states item, verify desktop and 375px, light and dark.
