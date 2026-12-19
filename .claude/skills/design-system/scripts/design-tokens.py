#!/usr/bin/env python3
"""Keep DESIGN.md an exact mirror of src/app/globals.css, and forbid hardcoded design values.

globals.css is the single source of truth (Tailwind 4 + shadcn read it). DESIGN.md's YAML frontmatter and
GENERATED blocks are derived from it; prose sections are preserved.

  design-tokens.py sync [ROOT]    regenerate DESIGN.md tokens from globals.css (creates it if missing)
  design-tokens.py check [ROOT]   exit 1 if DESIGN.md drifted or hardcoded values exist
  design-tokens.py lint [FILE...] report hardcoded design values (default: all non-vendored UI files)
  design-tokens.py hook           PostToolUse (stdin JSON): globals.css -> sync, DESIGN.md -> verify, UI -> lint

Allow a deliberate exception on one line with a comment containing `design-allow: <reason>`. Stdlib only.
"""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(os.environ.get("CLAUDE_PROJECT_DIR") or ".").resolve()
CSS = Path("src/app/globals.css")
DESIGN = Path("DESIGN.md")
UI_GLOBS = (
    "src/app/**/*.tsx",
    "src/app/**/*.ts",
    "src/components/**/*.tsx",
    "src/components/**/*.ts",
    "src/features/**/*.tsx",
    "src/features/**/*.ts",
)
VENDORED = re.compile(r"/components/(ui|assistant-ui)/")

# Our palette tokens and the shadcn semantic slots mapped to them.
PALETTE = ("ink", "ink-2", "surface", "ash", "line", "muted", "muted-dark")
FONTS = ("serif", "sans", "mono")
LAYOUT = ("side", "max")
SEMANTIC = (
    "background",
    "foreground",
    "card",
    "card-foreground",
    "popover",
    "popover-foreground",
    "primary",
    "primary-foreground",
    "secondary",
    "secondary-foreground",
    "muted-surface",
    "muted-foreground",
    "accent",
    "accent-foreground",
    "destructive",
    "destructive-foreground",
    "border",
    "input",
    "ring",
)


def css_block(css: str, selector: str) -> dict[str, str]:
    m = re.search(rf"(?m)^{re.escape(selector)}\s*\{{(.*?)^\}}", css, re.S)
    return dict(re.findall(r"--([\w-]+)\s*:\s*([^;]+);", m.group(1))) if m else {}


def parse_tokens(root: Path) -> dict:
    css = (root / CSS).read_text()
    root_vars = css_block(css, ":root")
    dark_vars = css_block(css, ".dark")
    theme = css_block(css, "@theme inline")
    pick = lambda names: {k: root_vars[k].strip() for k in names if k in root_vars}
    return {
        "colors": pick(PALETTE),
        "dark": {k: v.strip() for k, v in dark_vars.items()},
        "typography": pick(FONTS),
        "layout": pick(LAYOUT),
        "semantic": {
            k: root_vars[k].strip() for k in SEMANTIC if k in root_vars
        },
        "theme": {
            k: v.strip() for k, v in theme.items() if k.startswith(("color-", "font-"))
        },
        "radius": root_vars.get("radius", "").strip(),
    }


def yaml_scalar(value: str) -> str:
    return json.dumps(value) if re.search(r"[:#\[\]{}&*!|>'\"%@`]", value) else value


def render_frontmatter(t: dict, name: str, desc: str) -> str:
    lines = ["---", f"name: {yaml_scalar(name)}", f"description: {yaml_scalar(desc)}", "tokens:"]
    lines.append("  colors:")
    lines += [f"    {k}: {yaml_scalar(v)}" for k, v in t["colors"].items()]
    lines.append("  dark:")
    lines += [f"    {k}: {yaml_scalar(v)}" for k, v in t["dark"].items()]
    lines.append("  typography:")
    lines += [f"    {k}: {yaml_scalar(v)}" for k, v in t["typography"].items()]
    lines.append("  layout:")
    lines += [f"    {k}: {yaml_scalar(v)}" for k, v in t["layout"].items()]
    lines.append("  semantic:")
    lines += [f"    {k}: {yaml_scalar(v)}" for k, v in t["semantic"].items()]
    lines.append(f"  radius: {yaml_scalar(t['radius'])}")
    lines.append("---")
    return "\n".join(lines) + "\n"


def gen_blocks(t: dict) -> dict[str, str]:
    colors = ["| Token | Tailwind | Light | Dark |", "| --- | --- | --- | --- |"]
    colors += [
        f"| `--{k}` | `bg-{k}` / `text-{k}` / `border-{k}` | `{v}` | `{t['dark'].get(k, '-')}` |"
        for k, v in t["colors"].items()
    ]
    semantic = ["| shadcn slot | Tailwind | Light | Dark |", "| --- | --- | --- | --- |"]
    semantic += [
        f"| `--{k}` | `bg-{k}` / `text-{k}` | `{v}` | `{t['dark'].get(k, '-')}` |"
        for k, v in t["semantic"].items()
    ]
    typo = ["| Role | Tailwind | Font stack |", "| --- | --- | --- |"]
    cls = {"serif": "font-heading", "sans": "font-sans", "mono": "font-mono"}
    typo += [f"| {k} | `{cls[k]}` | `{v}` |" for k, v in t["typography"].items()]
    typo += [
        "",
        "Serif headings are weight 400 with tight tracking; mono is uppercase for eyebrows and labels.",
    ]
    layout = ["| Token | Value | Use |", "| --- | --- | --- |"]
    uses = {"side": "page gutter padding", "max": "content max width"}
    layout += [f"| `--{k}` | `{v}` | {uses.get(k, '')} |" for k, v in t["layout"].items()]
    layout += ["", f"Base radius: `--radius: {t['radius']}`. Hairline 1px borders; no shadows or gradients."]
    return {
        "colors": "\n".join(colors),
        "semantic": "\n".join(semantic),
        "typography": "\n".join(typo),
        "layout": "\n".join(layout),
    }


SKELETON = """
# Design System: Openapp

## Overview
Minimal editorial look: ink on warm surface, serif headings, generous whitespace, hairline borders.
No shadows, no gradients. Values come only from `src/app/globals.css`; this file mirrors them.

## Colors
<!-- GENERATED:colors:start -->
<!-- GENERATED:colors:end -->

## Semantic slots
<!-- GENERATED:semantic:start -->
<!-- GENERATED:semantic:end -->

## Typography
<!-- GENERATED:typography:start -->
<!-- GENERATED:typography:end -->

## Layout
<!-- GENERATED:layout:start -->
<!-- GENERATED:layout:end -->

## Rules
- Only shadcn components from `src/components/ui/*`; lucide icons only. No hand-rolled buttons, inputs, dialogs, cards, or tables.
- Colors, sizes, and fonts come from tokens and the Tailwind scale: no hex/rgb, no arbitrary values (`w-[123px]`), no inline style literals.
- Headings use `font-heading`, body inherits `font-sans`, eyebrows and labels use `font-mono uppercase`.
- Change values only in `globals.css`, then run `pnpm design:tokens` (or `design-tokens.py sync`).
- A deliberate exception needs a `design-allow: <reason>` comment on the same line.
"""


def render_design(root: Path, existing: str | None) -> str:
    t = parse_tokens(root)
    try:
        project = json.loads((root / "package.json").read_text()).get("name", "openapp")
    except (OSError, json.JSONDecodeError):
        project = "openapp"
    name = f"{project} design system"
    desc = "Visual system for Openapp, mirrored from src/app/globals.css"
    body = SKELETON
    if existing:
        fm = re.match(r"---\n(.*?)\n---\n", existing, re.S)
        if fm:
            if m := re.search(r"^name:\s*(.+)$", fm.group(1), re.M):
                name = json.loads(m.group(1)) if m.group(1).startswith('"') else m.group(1).strip()
            if m := re.search(r"^description:\s*(.+)$", fm.group(1), re.M):
                desc = json.loads(m.group(1)) if m.group(1).startswith('"') else m.group(1).strip()
            body = existing[fm.end():]
        else:
            body = existing
    for key, content in gen_blocks(t).items():
        start, end = f"<!-- GENERATED:{key}:start -->", f"<!-- GENERATED:{key}:end -->"
        if start in body and end in body:
            body = re.sub(
                rf"{re.escape(start)}.*?{re.escape(end)}",
                lambda _: f"{start}\n{content}\n{end}",
                body,
                flags=re.S,
            )
    return render_frontmatter(t, name, desc) + "\n" + body.lstrip("\n")


# ----------------------------------------------------------------------------- hardcoded-value lint

TAILWIND_PALETTE = r"(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)"
UTIL = r"(?:bg|text|border|ring|fill|stroke|from|via|to|outline|decoration|divide|placeholder|shadow|accent|caret)"
RULES = [
    (
        "color-literal",
        re.compile(r"#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\("),
        "hardcoded color: use a theme token (bg-ink, text-muted-foreground, border-line, …)",
    ),
    (
        "palette-color",
        re.compile(rf"(?<![\w-]){UTIL}-{TAILWIND_PALETTE}-\d{{2,3}}\b|(?<![\w-]){UTIL}-(?:black|white)\b"),
        "Tailwind palette color: use a semantic token (primary, muted-foreground, border, …)",
    ),
    (
        "arbitrary-value",
        re.compile(r"(?<![\w-])[a-z][\w-]*-\[(?!var\(--|calc\(var\(--|--spacing)[^\]\s]+\]"),
        "arbitrary value: use the Tailwind scale or a token (add one in globals.css if missing)",
    ),
    (
        "inline-style",
        re.compile(r"style=\{\{[^}]*(?:\d+px|#[0-9a-fA-F]{3,8}|rgba?\(|fontSize|fontFamily|color:)"),
        "inline style literal: use classes and tokens",
    ),
    (
        "font-literal",
        re.compile(r"font-\[[\"']|fontFamily\s*:"),
        "hardcoded font: use font-sans / font-heading / font-mono",
    ),
    (
        "shadow-gradient",
        re.compile(rf"(?<![\w-]){UTIL}-(?:shadow|gradient)\b|drop-shadow|box-shadow|linear-gradient|radial-gradient"),
        "shadows and gradients are not part of this design: use hairline borders and whitespace",
    ),
]


def lint_file(path: Path) -> list[str]:
    rel = path.resolve().relative_to(ROOT).as_posix()
    if VENDORED.search("/" + rel):
        return []
    text = path.read_text(errors="replace")
    findings = []
    for n, line in enumerate(text.splitlines(), 1):
        if "design-allow:" in line or line.lstrip().startswith(("import ", "//", "*", "/*")):
            continue
        for rid, rx, msg in RULES:
            if m := rx.search(line):
                findings.append(f"{rel}:{n}: [{rid}] `{m.group(0)}`: {msg}")
    return findings


def ui_files(root: Path) -> list[Path]:
    seen: list[Path] = []
    for g in UI_GLOBS:
        for p in sorted(root.glob(g)):
            rel = p.relative_to(root).as_posix()
            if p.is_file() and not VENDORED.search("/" + rel) and p not in seen:
                seen.append(p)
    return seen


# ----------------------------------------------------------------------------- CLI


def main() -> int:
    args = sys.argv[1:]
    cmd = args[0] if args else "check"
    global ROOT
    if cmd in ("sync", "check") and len(args) > 1:
        ROOT = Path(args[1]).resolve()
    design = ROOT / DESIGN
    if cmd == "sync":
        existing = design.read_text() if design.exists() else None
        new = render_design(ROOT, existing)
        if existing != new:
            design.write_text(new)
            print(f"DESIGN.md synced from globals.css ({'created' if existing is None else 'updated'})")
        else:
            print("DESIGN.md already mirrors globals.css")
        return 0
    if cmd == "check":
        problems = []
        if not design.exists():
            problems.append(f"{DESIGN} missing: run `design-tokens.py sync`")
        elif design.read_text() != render_design(ROOT, design.read_text()):
            problems.append(f"{DESIGN} is out of sync with globals.css: edit globals.css, then `design-tokens.py sync`")
        problems += [f for p in ui_files(ROOT) for f in lint_file(p)]
        for problem in problems:
            print(problem)
        print("design tokens: ok" if not problems else f"design tokens: {len(problems)} problem(s)")
        return 1 if problems else 0
    if cmd == "lint":
        files = [Path(a) for a in args[1:]] or ui_files(ROOT)
        findings = [f for p in files if p.exists() for f in lint_file(p)]
        print("\n".join(findings) or "no hardcoded design values")
        return 1 if findings else 0
    if cmd == "hook":
        try:
            fp = json.load(sys.stdin).get("tool_input", {}).get("file_path", "")
        except json.JSONDecodeError:
            return 0
        if not fp:
            return 0
        p = Path(fp).resolve()
        if not p.exists() or ROOT not in p.parents:
            return 0
        rel = p.relative_to(ROOT).as_posix()
        if rel == CSS.as_posix():
            existing = design.read_text() if design.exists() else None
            new = render_design(ROOT, existing)
            if existing != new:
                design.write_text(new)
                print(json.dumps({
                    "hookSpecificOutput": {
                        "hookEventName": "PostToolUse",
                        "additionalContext": f"globals.css changed -> {DESIGN} regenerated to mirror it.",
                    }
                }))
            return 0
        if rel == DESIGN.as_posix():
            if design.read_text() != render_design(ROOT, design.read_text()):
                print(
                    f"{DESIGN} tokens are generated from globals.css and must mirror it. Revert the token edit, "
                    "change globals.css instead (then run design-tokens.py sync). Only prose is hand-editable.",
                    file=sys.stderr,
                )
                return 2
            return 0
        if re.search(r"\.(tsx|ts|css)$", rel):
            findings = lint_file(p)
            if findings:
                print(
                    "Hardcoded design values. Use design tokens (see DESIGN.md):\n- " + "\n- ".join(findings),
                    file=sys.stderr,
                )
                return 2
        return 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main())
