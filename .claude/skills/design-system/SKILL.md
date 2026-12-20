---
name: design-system
description: Our UI design system (Agentbase look: shadcn/ui zinc defaults, Geist, dark default; tokens in src/app/globals.css mirrored to DESIGN.md). Use BEFORE planning or building any UI - pages, forms, dialogs, tables, charts, empty states - to cover all states and flows and reuse existing components.
when_to_use: Any new screen, component, layout, or visual change in src/; "design", "build a page", "add a form", "make a dashboard".
paths:
  - "src/**/*.tsx"
---
<!-- last-verified: 2026-12-19 -->
# Design system: Agentbase look

Stock shadcn/ui theme on the zinc base, dark by default (light supported), radius 0.625rem, Geist and Geist Mono.
Hairline borders, muted surfaces, near-white primary pills, centred empty states with an icon tile.
Source of truth: `src/app/globals.css`; `DESIGN.md` mirrors it.

## Before designing (planning)
1. Read `DESIGN.md` for the tokens and rules; map every state, flow, and condition with [ux-states.md](ux-states.md) in the plan.
2. Decide per element: existing `src/components/ui/*` or `src/components/assistant-ui/*` component -> build it ourselves with those components.
3. Keep pages quiet: one primary action, hairline borders and muted surfaces instead of boxes or shadows.

## Implementing
- Compose from `src/components/ui/` (shadcn, vendored). Need another base component? `pnpm dlx shadcn@latest add <name>`.
- Use the tokens and Tailwind scale only: `bg-background`, `bg-card`, `bg-muted`, `text-muted-foreground`, `border-border`, `text-primary`, `font-sans`, `font-mono`.
- Icons: lucide only (`lucide-react`). No emoji, no hand-rolled SVG icons.
- Body and headings use `font-sans` (Geist); labels and counters use `font-mono` (Geist Mono, often uppercase).
- Workspace pages: Agentbase page header (title + count + subtitle, primary pill button and search pill right), pill tabs, container-query grids (`@container` + `@workspace:grid-cols-3`).
- Empty states: centred icon tile + title + one line + secondary pill button. Cards: hairline border, rounded-xl.
- Never use hex/rgb/oklch literals, Tailwind palette colors (`zinc-500`), arbitrary values (`w-[123px]`), inline style literals, or shadows/gradients.
- Motion: only `motion-*` utilities from `globals.css` (`motion-colors`, `motion-ui`, `motion-lift`, `motion-press`, `motion-enter`, `motion-fade`, `motion-stagger`).
- No ad hoc `transition-*`, `duration-*`, `ease-*`, `animate-*` classes or timing values; motion tokens live only in `globals.css`.
- The motion utilities handle `prefers-reduced-motion`; never re-implement it per component.
- Brand scopes: public pages use `.brand` (light, blue primary); Studio uses `.studio` (dark, blue primary). Style through tokens, never scope-specific colors.

## Tokens: globals.css ⇄ DESIGN.md mirror
- `src/app/globals.css` is the single source; `DESIGN.md` frontmatter and GENERATED blocks mirror it (`design-tokens.py`).
- Token values come from the shadcn CLI (`pnpm dlx shadcn@latest apply --preset <code> --only theme,font`); never hand-write them.
- Editing globals.css regenerates DESIGN.md automatically via the PostToolUse hook. Hand-editing DESIGN.md tokens is blocked; only prose is editable.
- `pnpm design:tokens` (in `pnpm check`) fails on drift or on any hardcoded design value. Exception: a `design-allow: <reason>` comment on the same line.

## Rules
- Only shadcn components from `src/components/ui/*` and assistant-ui elements from `src/components/assistant-ui/*`. No hand-rolled buttons, inputs, dialogs, cards, or tables.
- Colors only via theme tokens (`bg-primary`, `text-muted-foreground`, `border`, `chart-*`). No hex, rgb, oklch, or arbitrary color values.
- Reserve `primary` for the next action; decorative surfaces stay quieter than the CTA beside them.
- Cards follow Card -> CardHeader (CardTitle, CardDescription) -> CardContent -> CardFooter.
- `components/ui/` and `components/assistant-ui/` are vendored: don't edit them. Update with `shadcn add <name> --overwrite`.
- Before calling UI work done: run `pnpm design:tokens`, check every ux-states item, verify desktop and 375px, light and dark.
