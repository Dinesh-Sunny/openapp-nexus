#!/usr/bin/env python3
"""Desktop-Code bridge hook (kit v3, 2026-11-25). Stdlib only, Python 3.8+.
Modes:
  session-start  - SessionStart hook: picks this session's inbox, returns watchPaths + context (+ unread lines)
  file-changed   - FileChanged hook (async + asyncRewake): prints new inbox text to stderr, exit 2 wakes Claude
  cwd-changed    - CwdChanged hook: re-arms the inbox watch (a `cd` replaces the dynamic watch list - watcher died 25 Nov)
Inbox: <project>/.claude/bridge/inbox-<name>.md (append-only, written by the Desktop chat).
Offsets: <project>/.claude/bridge/state/<inbox>.offset (outside the watch list, so no loop).
Protocol: vault Knowledge/Tech Stack/Claude Desktop and Code/12 Desktop-Code Protocol.
"""
import fcntl, json, os, re, sys
from pathlib import Path

def load_input():
    try:
        return json.load(sys.stdin)
    except Exception:
        return {}

def slug(s):
    s = re.sub(r"[^a-z0-9_-]+", "-", (s or "").strip().lower()).strip("-")
    return s or "main"

def paths(data):
    root = Path(os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd())
    bridge = root / ".claude" / "bridge"
    state = bridge / "state"
    state.mkdir(parents=True, exist_ok=True)
    return root, bridge, state

def read_new(inbox, state):
    off_file = state / (inbox.name + ".offset")
    with open(off_file, "a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        lock.seek(0)
        try:
            off = int(lock.read().strip() or 0)
        except ValueError:
            off = 0
        data = inbox.read_bytes() if inbox.exists() else b""
        if off > len(data):
            off = 0  # file was replaced; start over
        new = data[off:]
        lock.seek(0); lock.truncate(); lock.write(str(len(data))); lock.flush()
    return new.decode("utf-8", "replace").strip()

def session_start(data):
    root, bridge, state = paths(data)
    name = slug(data.get("session_title") or os.environ.get("BRIDGE_NAME") or "main")
    inbox = bridge / ("inbox-%s.md" % name)
    sid = data.get("session_id")
    if sid:
        (state / ("session-%s.name" % slug(sid))).write_text(name)
    inbox.touch(exist_ok=True)
    unread = read_new(inbox, state)
    wake = ""
    try:
        wake = json.load(open(bridge / "wake.json")).get("desktop_wake_trigger", "")
    except Exception:
        pass
    outbox = bridge / ("outbox-%s.md" % name)
    ctx = (
        "Desktop-Code bridge is on for this session. Bridge name: %s. "
        "Messages from Dinesh's Desktop chat (the Obsidian project chat) are appended to %s and arrive as wake-ups. "
        "Every bridge message starts with one line: KIND id from sender to receiver, where KIND is TASK, ASK, BLOCK, ANSWER, DONE, FAIL or NOTE. "
        "The Desktop chat is not a SendMessage target (probe P-C1, 25 Nov 2026). Replies to it are appended to %s "
        "(a blank line, then the message with the same first line, repeating the id it closes), and then the Desktop chat is woken by the RemoteTrigger tool "
        "with action run on trigger %s - only run, never create, update or delete. "
        "SendMessage stays the path between Claude Code sessions. "
        "DONE and NOTE get no auto-reply. Approvals, consent and secrets never travel in bridge messages; anything needing Dinesh's yes is asked through the Desktop chat. "
        "The inbox file is written only by the Desktop chat and read only by the bridge hook."
        % (name, inbox, outbox, wake or "(missing: .claude/bridge/wake.json)")
    )
    if unread:
        ctx += "\n\nUnread bridge messages since last session:\n" + unread
    out = {"hookSpecificOutput": {"hookEventName": "SessionStart",
                                  "additionalContext": ctx,
                                  "watchPaths": [str(inbox)]}}
    print(json.dumps(out))
    return 0

def cwd_changed(data):
    _, bridge, state = paths(data)
    sid = data.get("session_id") or ""
    f = state / ("session-%s.name" % slug(sid))
    if f.exists():
        name = f.read_text().strip()
    else:  # session started before v3: fall back to the only inbox, else BRIDGE_NAME, else main
        boxes = sorted(bridge.glob("inbox-*.md"))
        name = boxes[0].name[6:-3] if len(boxes) == 1 else slug(os.environ.get("BRIDGE_NAME") or "main")
    inbox = bridge / ("inbox-%s.md" % name)
    inbox.touch(exist_ok=True)
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "CwdChanged", "watchPaths": [str(inbox)]}}))
    return 0

def file_changed(data):
    fp = Path(data.get("file_path") or "")
    if not re.fullmatch(r"inbox-[a-z0-9_-]+\.md", fp.name) or data.get("event") == "unlink":
        return 0
    _, _, state = paths(data)
    new = read_new(fp, state)
    if not new:
        return 0
    name = fp.name[len("inbox-"):-len(".md")]
    sys.stderr.write("Bridge message for %s from the Desktop chat:\n%s\n" % (name, new))
    return 2

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    data = load_input()
    sys.exit({"session-start": session_start, "file-changed": file_changed, "cwd-changed": cwd_changed}.get(mode, lambda d: 0)(data))
