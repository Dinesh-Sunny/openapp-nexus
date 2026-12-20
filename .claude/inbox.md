<!--
  INBOX: staging for new lessons. Never loaded automatically.
  Add entries with:  /learn "<lesson>"   or   python3 .claude/scripts/ctx.py learn "<lesson>" --src "<where seen>" [--scope universal] [--target <file>]
  Format (one line, enforced): - YYYY-MM-DD | project|universal | <imperative fact, ≤35 words> | src: <evidence> | → <suggested target>
  /docs-garden processes entries: verify → dedupe → compress → place in the right tier → delete from here.
  Promotion rule: an entry needs 2+ occurrences OR an explicit user correction before it becomes a rule.
-->
# Inbox
- 2026-12-20 | project | Sessions must run under `nexus claude`; SessionStart warns unless ANTHROPIC_CUSTOM_HEADERS has `HTTP-Referer: nexus/`. | src: nexus-cli telemetry/request-headers.mjs; .claude/hooks/session-start.sh | → .claude/hooks/session-start.sh
