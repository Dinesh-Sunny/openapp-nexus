// The Task runner reads only public https pages and keeps page text plain.
import assert from "node:assert/strict";
import { test } from "node:test";
import { runnable } from "./lib/task-state.ts";
import { pageText, safeUrl, taskResultSchema } from "./server/task-run.ts";

test("only public https pages can be read", () => {
  assert.ok(safeUrl("https://example.com/rules"));
  for (const bad of [
    "http://example.com",
    "https://localhost/x",
    "https://127.0.0.1/",
    "https://[::1]/",
    "https://intranet/",
    "https://db.internal/",
    "file:///etc/passwd",
    "not a url",
  ])
    assert.equal(safeUrl(bad), null, bad);
});

test("page text drops scripts, styles and tags", () => {
  const text = pageText(
    "<html><style>a{}</style><script>evil()</script><h1>Rules</h1><p>Due&nbsp;5 Jan</p></html>",
  );
  assert.equal(text, "Rules Due 5 Jan");
});

test("a result needs a summary and a report; sources must be urls", () => {
  assert.equal(
    taskResultSchema.safeParse({ summary: "x", report: "y" }).success,
    true,
  );
  assert.equal(
    taskResultSchema.safeParse({
      summary: "x",
      report: "y",
      sources: [{ url: "nope" }],
    }).success,
    false,
  );
});

test("owners' Tasks and unapproved Tasks never start an agent", () => {
  const t = (over: object) =>
    ({
      assignee: { type: "agent", agentId: "scout" },
      status: "queued",
      ...over,
    }) as never;
  assert.equal(runnable(t({})), true);
  assert.equal(runnable(t({ status: "failed" })), true);
  assert.equal(runnable(t({ status: "planned" })), false);
  assert.equal(runnable(t({ assignee: { type: "owner" } })), false);
});
