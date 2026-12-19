# Desktop-Code bridge (kit v2)
Lets Dinesh's Claude Desktop chat wake a Claude Code session in this repo without timers.
- Desktop appends a message to `.claude/bridge/inbox-<name>.md` (git-ignored via `.git/info/exclude`).
- `SessionStart` hook sets the watch path; `FileChanged` hook (async + asyncRewake) prints new text and exits 2, which wakes the session.
- Code replies by appending to `.claude/bridge/outbox-<name>.md`, then `RemoteTrigger` run on the Desktop chat's session-bound scheduled task (id in git-ignored `.claude/bridge/wake.json`). The Desktop chat is not a `SendMessage` target.
- Start: `claude --rc --name <name> --settings .claude/bridge/inbound.json` (inbound.json sets `crossSessionInbound: accept`, which only `--settings`, user or managed settings can loosen).
- Message format and rules: vault `Knowledge/Tech Stack/Claude Desktop and Code/12 Desktop-Code Protocol`.
