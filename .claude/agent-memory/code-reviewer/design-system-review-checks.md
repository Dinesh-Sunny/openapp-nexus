---
name: design-system-review-checks
description: Recurring UI/design-system defects in openapp-nexus drafts (theme scope classes vs portals, brand blue contrast on dark, motion utility specificity, stale-fetch guards, hand-rolled tabs); check on any globals.css, shell or Studio UI diff
metadata:
  type: project
---

First seen reviewing feat/studio-shell-brand (2026-12-20).

- Scope classes (`.brand`, `.studio`) set CSS vars on a wrapper div; Base UI portals (DropdownMenu, Dialog, Tooltip, Sheet) render in body, outside the scope, so they fall back to root `.dark` tokens.
- Brand blue #0066FF: white text passes (4.8:1), but `text-primary` on dark card (~3.6:1), dark `bg-background` text on blue (~4.0:1) and `primary-foreground/90` (~4.2:1) fail AA for small text.
- `motion-stagger` reduced-motion block resets `animation-delay` on `& > *`, but `& > :nth-child(k)` has higher specificity, so delays survive.
- Draft fetch effects use a ref "request id" that omits some deps (e.g. industry filter), so a slower stale response wins. Prefer effect cleanup with a cancelled flag.
- No shadcn Tabs/ToggleGroup installed; drafts hand-roll `role="tab"` Buttons without arrow keys or roving tabindex.
- Next 16 deprecated `<Image priority>`; use `preload` or `loading="eager"`.

**Why:** all pass `pnpm check` and `design:tokens`; they show only with a screen reader, contrast checker, slow network, or reduced motion.
**How to apply:** grep `priority`, `role="tab"`, `useRef("")` request guards and `text-primary` in dark scopes; compute contrast for any new brand token. See also [[next-react-form-review-checks]].
