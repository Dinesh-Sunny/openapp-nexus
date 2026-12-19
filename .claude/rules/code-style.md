<!-- last-verified: 2026-12-19 -->
<!--
  Rule with no `paths:` frontmatter: loads at session start, like CLAUDE.md.
  Docs: https://code.claude.com/docs/en/memory#organize-rules-with-claude/rules/
-->
# Code style

- Match the style of the file you are editing before applying any rule below.
- TS: camelCase vars/functions, PascalCase types and components, SCREAMING_SNAKE constants.
- TS exports: named exports, except where Next.js requires default (`page`, `layout`, `route` files).
- Imports: alias `@/*`; Biome owns import order.
- Functions: small, single-purpose; early returns over nested conditionals.
- Types: TS strict with no `any`. Explicit types at module boundaries.
- Errors: never swallow them; handle at boundaries with typed errors.
- Constants and config live in one module per package. No magic numbers or strings inline.
- Comments explain *why*. Delete commented-out code.
- Formatting is owned by Biome; the PostToolUse hook runs it.
