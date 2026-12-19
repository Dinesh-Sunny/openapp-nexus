---
name: openapp-nexus design system
description: Visual system for Openapp, mirrored from src/app/globals.css
tokens:
  colors:
    ink: "#280016"
    ink-2: "#4d0f31"
    surface: "#f9f7f5"
    ash: "#f4f0ec"
    line: "#e2ddd8"
    muted: "#706666"
    muted-dark: "#c9c2c2"
  dark:
    background: var(--ink)
    foreground: var(--surface)
    card: var(--ink)
    card-foreground: var(--surface)
    popover: var(--ink)
    popover-foreground: var(--surface)
    primary: var(--surface)
    primary-foreground: var(--ink)
    secondary: var(--ink-2)
    secondary-foreground: var(--surface)
    muted-surface: var(--ink-2)
    muted-foreground: var(--muted-dark)
    accent: var(--ink-2)
    accent-foreground: var(--surface)
    destructive: var(--muted-dark)
    destructive-foreground: var(--ink)
    border: var(--ink-2)
    input: var(--ink-2)
    ring: var(--muted-dark)
  typography:
    serif: "Georgia, \"Times New Roman\", serif"
    sans: "var(--font-inter), \"Inter Variable\", Inter, Arial, sans-serif"
    mono: "var(--font-dm-mono), \"DM Mono\", \"SF Mono\", Consolas, monospace"
  layout:
    side: clamp(20px, 6vw, 80px)
    max: 1280px
  semantic:
    background: var(--surface)
    foreground: var(--ink)
    card: var(--surface)
    card-foreground: var(--ink)
    popover: var(--surface)
    popover-foreground: var(--ink)
    primary: var(--ink)
    primary-foreground: var(--surface)
    secondary: var(--ash)
    secondary-foreground: var(--ink)
    muted-surface: var(--ash)
    muted-foreground: var(--muted)
    accent: var(--ash)
    accent-foreground: var(--ink)
    destructive: var(--ink-2)
    destructive-foreground: var(--surface)
    border: var(--line)
    input: var(--line)
    ring: var(--ink-2)
  radius: 0rem
---

# Design System: Openapp

## Overview

Minimal editorial look: ink on warm surface, serif headings, generous whitespace, hairline borders.
No shadows, no gradients. Values come only from `src/app/globals.css`; this file mirrors them.

## Colors

<!-- GENERATED:colors:start -->
| Token | Tailwind | Light | Dark |
| --- | --- | --- | --- |
| `--ink` | `bg-ink` / `text-ink` / `border-ink` | `#280016` | `-` |
| `--ink-2` | `bg-ink-2` / `text-ink-2` / `border-ink-2` | `#4d0f31` | `-` |
| `--surface` | `bg-surface` / `text-surface` / `border-surface` | `#f9f7f5` | `-` |
| `--ash` | `bg-ash` / `text-ash` / `border-ash` | `#f4f0ec` | `-` |
| `--line` | `bg-line` / `text-line` / `border-line` | `#e2ddd8` | `-` |
| `--muted` | `bg-muted` / `text-muted` / `border-muted` | `#706666` | `-` |
| `--muted-dark` | `bg-muted-dark` / `text-muted-dark` / `border-muted-dark` | `#c9c2c2` | `-` |
<!-- GENERATED:colors:end -->

## Semantic slots

<!-- GENERATED:semantic:start -->
| shadcn slot | Tailwind | Light | Dark |
| --- | --- | --- | --- |
| `--background` | `bg-background` / `text-background` | `var(--surface)` | `var(--ink)` |
| `--foreground` | `bg-foreground` / `text-foreground` | `var(--ink)` | `var(--surface)` |
| `--card` | `bg-card` / `text-card` | `var(--surface)` | `var(--ink)` |
| `--card-foreground` | `bg-card-foreground` / `text-card-foreground` | `var(--ink)` | `var(--surface)` |
| `--popover` | `bg-popover` / `text-popover` | `var(--surface)` | `var(--ink)` |
| `--popover-foreground` | `bg-popover-foreground` / `text-popover-foreground` | `var(--ink)` | `var(--surface)` |
| `--primary` | `bg-primary` / `text-primary` | `var(--ink)` | `var(--surface)` |
| `--primary-foreground` | `bg-primary-foreground` / `text-primary-foreground` | `var(--surface)` | `var(--ink)` |
| `--secondary` | `bg-secondary` / `text-secondary` | `var(--ash)` | `var(--ink-2)` |
| `--secondary-foreground` | `bg-secondary-foreground` / `text-secondary-foreground` | `var(--ink)` | `var(--surface)` |
| `--muted-surface` | `bg-muted-surface` / `text-muted-surface` | `var(--ash)` | `var(--ink-2)` |
| `--muted-foreground` | `bg-muted-foreground` / `text-muted-foreground` | `var(--muted)` | `var(--muted-dark)` |
| `--accent` | `bg-accent` / `text-accent` | `var(--ash)` | `var(--ink-2)` |
| `--accent-foreground` | `bg-accent-foreground` / `text-accent-foreground` | `var(--ink)` | `var(--surface)` |
| `--destructive` | `bg-destructive` / `text-destructive` | `var(--ink-2)` | `var(--muted-dark)` |
| `--destructive-foreground` | `bg-destructive-foreground` / `text-destructive-foreground` | `var(--surface)` | `var(--ink)` |
| `--border` | `bg-border` / `text-border` | `var(--line)` | `var(--ink-2)` |
| `--input` | `bg-input` / `text-input` | `var(--line)` | `var(--ink-2)` |
| `--ring` | `bg-ring` / `text-ring` | `var(--ink-2)` | `var(--muted-dark)` |
<!-- GENERATED:semantic:end -->

## Typography

<!-- GENERATED:typography:start -->
| Role | Tailwind | Font stack |
| --- | --- | --- |
| serif | `font-heading` | `Georgia, "Times New Roman", serif` |
| sans | `font-sans` | `var(--font-inter), "Inter Variable", Inter, Arial, sans-serif` |
| mono | `font-mono` | `var(--font-dm-mono), "DM Mono", "SF Mono", Consolas, monospace` |

Serif headings are weight 400 with tight tracking; mono is uppercase for eyebrows and labels.
<!-- GENERATED:typography:end -->

## Layout

<!-- GENERATED:layout:start -->
| Token | Value | Use |
| --- | --- | --- |
| `--side` | `clamp(20px, 6vw, 80px)` | page gutter padding |
| `--max` | `1280px` | content max width |

Base radius: `--radius: 0rem`. Hairline 1px borders; no shadows or gradients.
<!-- GENERATED:layout:end -->

## Rules

- Only shadcn components from `src/components/ui/*`; lucide icons only. No hand-rolled buttons, inputs, dialogs, cards, or tables.
- Colors, sizes, and fonts come from tokens and the Tailwind scale: no hex/rgb, no arbitrary values (`w-[123px]`), no inline style literals.
- Headings use `font-heading`, body inherits `font-sans`, eyebrows and labels use `font-mono uppercase`.
- Change values only in `globals.css`, then run `pnpm design:tokens` (or `design-tokens.py sync`).
- A deliberate exception needs a `design-allow: <reason>` comment on the same line.
