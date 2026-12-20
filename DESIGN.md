---
name: openapp-nexus design system
description: Visual system for Openapp, mirrored from src/app/globals.css
tokens:
  semantic:
    card: oklch(1 0 0)
    card-foreground: oklch(0.141 0.005 285.823)
    popover: oklch(1 0 0)
    popover-foreground: oklch(0.141 0.005 285.823)
    primary: oklch(0.21 0.006 285.885)
    primary-foreground: oklch(0.985 0 0)
    secondary: oklch(0.967 0.001 286.375)
    secondary-foreground: oklch(0.21 0.006 285.885)
    muted: oklch(0.967 0.001 286.375)
    muted-foreground: oklch(0.552 0.016 285.938)
    accent: oklch(0.967 0.001 286.375)
    accent-foreground: oklch(0.21 0.006 285.885)
    destructive: oklch(0.577 0.245 27.325)
    border: oklch(0.92 0.004 286.32)
    input: oklch(0.92 0.004 286.32)
    ring: oklch(0.705 0.015 286.067)
    background: oklch(1 0 0)
    foreground: oklch(0.141 0.005 285.823)
    chart-1: oklch(0.871 0.006 286.286)
    chart-2: oklch(0.552 0.016 285.938)
    chart-3: oklch(0.442 0.017 285.786)
    chart-4: oklch(0.37 0.013 285.805)
    chart-5: oklch(0.274 0.006 286.033)
    sidebar: oklch(0.985 0 0)
    sidebar-foreground: oklch(0.141 0.005 285.823)
    sidebar-primary: oklch(0.21 0.006 285.885)
    sidebar-primary-foreground: oklch(0.985 0 0)
    sidebar-accent: oklch(0.967 0.001 286.375)
    sidebar-accent-foreground: oklch(0.21 0.006 285.885)
    sidebar-border: oklch(0.92 0.004 286.32)
    sidebar-ring: oklch(0.705 0.015 286.067)
    highlight: "#ff1493"
    highlight-foreground: "#ffffff"
    duration-fast: 120ms
    duration-base: 200ms
    duration-slow: 360ms
    stagger-step: 50ms
    enter-distance: 0.5rem
    lift-distance: 0.125rem
    press-scale: 0.97
  dark:
    background: oklch(0.141 0.005 285.823)
    foreground: oklch(0.985 0 0)
    card: oklch(0.21 0.006 285.885)
    card-foreground: oklch(0.985 0 0)
    popover: oklch(0.21 0.006 285.885)
    popover-foreground: oklch(0.985 0 0)
    primary: "#0066ff"
    primary-foreground: "#ffffff"
    secondary: oklch(0.274 0.006 286.033)
    secondary-foreground: oklch(0.985 0 0)
    muted-foreground: oklch(0.705 0.015 286.067)
    accent: oklch(0.274 0.006 286.033)
    accent-foreground: oklch(0.985 0 0)
    destructive: oklch(0.704 0.191 22.216)
    border: "oklch(1 0 0 / 10%)"
    input: "oklch(1 0 0 / 15%)"
    ring: "#0066ff"
    muted: oklch(0.274 0.006 286.033)
    chart-1: oklch(0.871 0.006 286.286)
    chart-2: oklch(0.552 0.016 285.938)
    chart-3: oklch(0.442 0.017 285.786)
    chart-4: oklch(0.37 0.013 285.805)
    chart-5: oklch(0.274 0.006 286.033)
    sidebar: oklch(0.21 0.006 285.885)
    sidebar-foreground: oklch(0.985 0 0)
    sidebar-primary: "#0066ff"
    sidebar-primary-foreground: "#ffffff"
    sidebar-accent: oklch(0.274 0.006 286.033)
    sidebar-accent-foreground: oklch(0.985 0 0)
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
| `--card` | `bg-card` / `text-card` | `oklch(1 0 0)` | `oklch(0.21 0.006 285.885)` |
| `--card-foreground` | `bg-card-foreground` / `text-card-foreground` | `oklch(0.141 0.005 285.823)` | `oklch(0.985 0 0)` |
| `--popover` | `bg-popover` / `text-popover` | `oklch(1 0 0)` | `oklch(0.21 0.006 285.885)` |
| `--popover-foreground` | `bg-popover-foreground` / `text-popover-foreground` | `oklch(0.141 0.005 285.823)` | `oklch(0.985 0 0)` |
| `--primary` | `bg-primary` / `text-primary` | `oklch(0.21 0.006 285.885)` | `#0066ff` |
| `--primary-foreground` | `bg-primary-foreground` / `text-primary-foreground` | `oklch(0.985 0 0)` | `#ffffff` |
| `--secondary` | `bg-secondary` / `text-secondary` | `oklch(0.967 0.001 286.375)` | `oklch(0.274 0.006 286.033)` |
| `--secondary-foreground` | `bg-secondary-foreground` / `text-secondary-foreground` | `oklch(0.21 0.006 285.885)` | `oklch(0.985 0 0)` |
| `--muted` | `bg-muted` / `text-muted` | `oklch(0.967 0.001 286.375)` | `oklch(0.274 0.006 286.033)` |
| `--muted-foreground` | `bg-muted-foreground` / `text-muted-foreground` | `oklch(0.552 0.016 285.938)` | `oklch(0.705 0.015 286.067)` |
| `--accent` | `bg-accent` / `text-accent` | `oklch(0.967 0.001 286.375)` | `oklch(0.274 0.006 286.033)` |
| `--accent-foreground` | `bg-accent-foreground` / `text-accent-foreground` | `oklch(0.21 0.006 285.885)` | `oklch(0.985 0 0)` |
| `--destructive` | `bg-destructive` / `text-destructive` | `oklch(0.577 0.245 27.325)` | `oklch(0.704 0.191 22.216)` |
| `--border` | `bg-border` / `text-border` | `oklch(0.92 0.004 286.32)` | `oklch(1 0 0 / 10%)` |
| `--input` | `bg-input` / `text-input` | `oklch(0.92 0.004 286.32)` | `oklch(1 0 0 / 15%)` |
| `--ring` | `bg-ring` / `text-ring` | `oklch(0.705 0.015 286.067)` | `#0066ff` |
| `--background` | `bg-background` / `text-background` | `oklch(1 0 0)` | `oklch(0.141 0.005 285.823)` |
| `--foreground` | `bg-foreground` / `text-foreground` | `oklch(0.141 0.005 285.823)` | `oklch(0.985 0 0)` |
| `--chart-1` | `bg-chart-1` / `text-chart-1` | `oklch(0.871 0.006 286.286)` | `oklch(0.871 0.006 286.286)` |
| `--chart-2` | `bg-chart-2` / `text-chart-2` | `oklch(0.552 0.016 285.938)` | `oklch(0.552 0.016 285.938)` |
| `--chart-3` | `bg-chart-3` / `text-chart-3` | `oklch(0.442 0.017 285.786)` | `oklch(0.442 0.017 285.786)` |
| `--chart-4` | `bg-chart-4` / `text-chart-4` | `oklch(0.37 0.013 285.805)` | `oklch(0.37 0.013 285.805)` |
| `--chart-5` | `bg-chart-5` / `text-chart-5` | `oklch(0.274 0.006 286.033)` | `oklch(0.274 0.006 286.033)` |
| `--sidebar` | `bg-sidebar` / `text-sidebar` | `oklch(0.985 0 0)` | `oklch(0.21 0.006 285.885)` |
| `--sidebar-foreground` | `bg-sidebar-foreground` / `text-sidebar-foreground` | `oklch(0.141 0.005 285.823)` | `oklch(0.985 0 0)` |
| `--sidebar-primary` | `bg-sidebar-primary` / `text-sidebar-primary` | `oklch(0.21 0.006 285.885)` | `#0066ff` |
| `--sidebar-primary-foreground` | `bg-sidebar-primary-foreground` / `text-sidebar-primary-foreground` | `oklch(0.985 0 0)` | `#ffffff` |
| `--sidebar-accent` | `bg-sidebar-accent` / `text-sidebar-accent` | `oklch(0.967 0.001 286.375)` | `oklch(0.274 0.006 286.033)` |
| `--sidebar-accent-foreground` | `bg-sidebar-accent-foreground` / `text-sidebar-accent-foreground` | `oklch(0.21 0.006 285.885)` | `oklch(0.985 0 0)` |
| `--sidebar-border` | `bg-sidebar-border` / `text-sidebar-border` | `oklch(0.92 0.004 286.32)` | `oklch(1 0 0 / 10%)` |
| `--sidebar-ring` | `bg-sidebar-ring` / `text-sidebar-ring` | `oklch(0.705 0.015 286.067)` | `#0066ff` |
| `--highlight` | `bg-highlight` / `text-highlight` | `#ff1493` | `-` |
| `--highlight-foreground` | `bg-highlight-foreground` / `text-highlight-foreground` | `#ffffff` | `-` |
| `--duration-fast` | `bg-duration-fast` / `text-duration-fast` | `120ms` | `-` |
| `--duration-base` | `bg-duration-base` / `text-duration-base` | `200ms` | `-` |
| `--duration-slow` | `bg-duration-slow` / `text-duration-slow` | `360ms` | `-` |
| `--stagger-step` | `bg-stagger-step` / `text-stagger-step` | `50ms` | `-` |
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
