---
name: openapp-nexus design system
description: Visual system for Openapp, mirrored from src/app/globals.css
tokens:
  semantic:
    door: "#0066ff"
    paper: "#ffffff"
    ink: "#280016"
    pink: "#ffc0e7"
    hot: "#e0117f"
    font-sans: var(--font-inter), Inter, Arial, sans-serif
    card: "#ffffff"
    card-foreground: "#280016"
    popover: "#ffffff"
    popover-foreground: "#280016"
    primary: "#0066ff"
    primary-foreground: "#ffffff"
    secondary: "#fdeef7"
    secondary-foreground: "#280016"
    muted: "#f1ece8"
    muted-foreground: "#6e5d66"
    accent: "#fdeef7"
    accent-foreground: "#280016"
    destructive: oklch(0.577 0.245 27.325)
    border: "#e8e0dc"
    input: "#ddd3ce"
    ring: "#0066ff"
    background: "#f9f7f5"
    foreground: "#280016"
    chart-1: "#257de0"
    chart-2: "#f47230"
    chart-3: "#00b894"
    chart-4: "#f2a600"
    chart-5: "#ee7fac"
    sidebar: "#fcfbfa"
    sidebar-foreground: "#280016"
    sidebar-primary: "#0066ff"
    sidebar-primary-foreground: "#ffffff"
    sidebar-accent: "#f1ece8"
    sidebar-accent-foreground: "#280016"
    sidebar-border: "#e8e0dc"
    sidebar-ring: "#0066ff"
    highlight: "#e0117f"
    highlight-foreground: "#ffffff"
    duration-fast: 120ms
    duration-base: 200ms
    duration-slow: 360ms
    stagger-step: 50ms
    aside-width: 20rem
    filters-width: 15rem
    enter-distance: 0.5rem
    lift-distance: 0.125rem
    press-scale: 0.97
  dark:
    highlight: "#e0117f"
    background: "#0f0d0e"
    foreground: "#f9f7f5"
    card: "#1a1618"
    card-foreground: "#f9f7f5"
    popover: "#1a1618"
    popover-foreground: "#f9f7f5"
    primary: "#0066ff"
    primary-foreground: "#ffffff"
    secondary: "#241e21"
    secondary-foreground: "#f9f7f5"
    muted-foreground: "#a69ca1"
    accent: "#241e21"
    accent-foreground: "#f9f7f5"
    destructive: oklch(0.704 0.191 22.216)
    border: "oklch(1 0 0 / 10%)"
    input: "oklch(1 0 0 / 15%)"
    ring: "#0066ff"
    muted: "#241e21"
    chart-1: "#338ced"
    chart-2: "#e76624"
    chart-3: "#00a888"
    chart-4: "#d28e05"
    chart-5: "#e24d8b"
    sidebar: "#141113"
    sidebar-foreground: "#f9f7f5"
    sidebar-primary: "#0066ff"
    sidebar-primary-foreground: "#ffffff"
    sidebar-accent: "#241e21"
    sidebar-accent-foreground: "#f9f7f5"
    sidebar-border: "oklch(1 0 0 / 10%)"
    sidebar-ring: "#0066ff"
  typography:
    font-heading: var(--font-sans)
    font-sans: var(--font-sans)
    font-mono: var(--font-mono)
  radius: 0.625rem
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
| Token | Tailwind | Light | Dark |
| --- | --- | --- | --- |
| `--door` | `bg-door` / `text-door` | `#0066ff` | `-` |
| `--paper` | `bg-paper` / `text-paper` | `#ffffff` | `-` |
| `--ink` | `bg-ink` / `text-ink` | `#280016` | `-` |
| `--pink` | `bg-pink` / `text-pink` | `#ffc0e7` | `-` |
| `--hot` | `bg-hot` / `text-hot` | `#e0117f` | `-` |
| `--font-sans` | `bg-font-sans` / `text-font-sans` | `var(--font-inter), Inter, Arial, sans-serif` | `-` |
| `--card` | `bg-card` / `text-card` | `#ffffff` | `#1a1618` |
| `--card-foreground` | `bg-card-foreground` / `text-card-foreground` | `#280016` | `#f9f7f5` |
| `--popover` | `bg-popover` / `text-popover` | `#ffffff` | `#1a1618` |
| `--popover-foreground` | `bg-popover-foreground` / `text-popover-foreground` | `#280016` | `#f9f7f5` |
| `--primary` | `bg-primary` / `text-primary` | `#0066ff` | `#0066ff` |
| `--primary-foreground` | `bg-primary-foreground` / `text-primary-foreground` | `#ffffff` | `#ffffff` |
| `--secondary` | `bg-secondary` / `text-secondary` | `#fdeef7` | `#241e21` |
| `--secondary-foreground` | `bg-secondary-foreground` / `text-secondary-foreground` | `#280016` | `#f9f7f5` |
| `--muted` | `bg-muted` / `text-muted` | `#f1ece8` | `#241e21` |
| `--muted-foreground` | `bg-muted-foreground` / `text-muted-foreground` | `#6e5d66` | `#a69ca1` |
| `--accent` | `bg-accent` / `text-accent` | `#fdeef7` | `#241e21` |
| `--accent-foreground` | `bg-accent-foreground` / `text-accent-foreground` | `#280016` | `#f9f7f5` |
| `--destructive` | `bg-destructive` / `text-destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `--border` | `bg-border` / `text-border` | `#e8e0dc` | `oklch(1 0 0 / 10%)` |
| `--input` | `bg-input` / `text-input` | `#ddd3ce` | `oklch(1 0 0 / 15%)` |
| `--ring` | `bg-ring` / `text-ring` | `#0066ff` | `#0066ff` |
| `--background` | `bg-background` / `text-background` | `#f9f7f5` | `#0f0d0e` |
| `--foreground` | `bg-foreground` / `text-foreground` | `#280016` | `#f9f7f5` |
| `--chart-1` | `bg-chart-1` / `text-chart-1` | `#257de0` | `#338ced` |
| `--chart-2` | `bg-chart-2` / `text-chart-2` | `#f47230` | `#e76624` |
| `--chart-3` | `bg-chart-3` / `text-chart-3` | `#00b894` | `#00a888` |
| `--chart-4` | `bg-chart-4` / `text-chart-4` | `#f2a600` | `#d28e05` |
| `--chart-5` | `bg-chart-5` / `text-chart-5` | `#ee7fac` | `#e24d8b` |
| `--sidebar` | `bg-sidebar` / `text-sidebar` | `#fcfbfa` | `#141113` |
| `--sidebar-foreground` | `bg-sidebar-foreground` / `text-sidebar-foreground` | `#280016` | `#f9f7f5` |
| `--sidebar-primary` | `bg-sidebar-primary` / `text-sidebar-primary` | `#0066ff` | `#0066ff` |
| `--sidebar-primary-foreground` | `bg-sidebar-primary-foreground` / `text-sidebar-primary-foreground` | `#ffffff` | `#ffffff` |
| `--sidebar-accent` | `bg-sidebar-accent` / `text-sidebar-accent` | `#f1ece8` | `#241e21` |
| `--sidebar-accent-foreground` | `bg-sidebar-accent-foreground` / `text-sidebar-accent-foreground` | `#280016` | `#f9f7f5` |
| `--sidebar-border` | `bg-sidebar-border` / `text-sidebar-border` | `#e8e0dc` | `oklch(1 0 0 / 10%)` |
| `--sidebar-ring` | `bg-sidebar-ring` / `text-sidebar-ring` | `#0066ff` | `#0066ff` |
| `--highlight` | `bg-highlight` / `text-highlight` | `#e0117f` | `#e0117f` |
| `--highlight-foreground` | `bg-highlight-foreground` / `text-highlight-foreground` | `#ffffff` | `-` |
| `--duration-fast` | `bg-duration-fast` / `text-duration-fast` | `120ms` | `-` |
| `--duration-base` | `bg-duration-base` / `text-duration-base` | `200ms` | `-` |
| `--duration-slow` | `bg-duration-slow` / `text-duration-slow` | `360ms` | `-` |
| `--stagger-step` | `bg-stagger-step` / `text-stagger-step` | `50ms` | `-` |
| `--aside-width` | `bg-aside-width` / `text-aside-width` | `20rem` | `-` |
| `--filters-width` | `bg-filters-width` / `text-filters-width` | `15rem` | `-` |
| `--enter-distance` | `bg-enter-distance` / `text-enter-distance` | `0.5rem` | `-` |
| `--lift-distance` | `bg-lift-distance` / `text-lift-distance` | `0.125rem` | `-` |
| `--press-scale` | `bg-press-scale` / `text-press-scale` | `0.97` | `-` |
<!-- GENERATED:semantic:end -->

## Typography

<!-- GENERATED:typography:start -->
| Role | Tailwind | Value |
| --- | --- | --- |
| heading | `font-heading` | `var(--font-sans)` |
| sans | `font-sans` | `var(--font-sans)` |
| mono | `font-mono` | `var(--font-mono)` |

Geist is loaded as `--font-sans` (body and headings); Geist Mono as `--font-mono` (labels, counters).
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
