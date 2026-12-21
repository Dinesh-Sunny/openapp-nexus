import assert from "node:assert/strict";
import { test } from "node:test";
import {
  byCriterion,
  type Criterion,
  columnOf,
  matches,
  needsYou,
  stats,
  type Task,
  timelineSpan,
  viewOf,
} from "./todo.ts";

const task = (over: Partial<Task>): Task => ({
  id: "t",
  spaceId: "s",
  playbookId: "p",
  title: "Read the rules",
  type: "content",
  assignee: { type: "agent", agentId: "scout" },
  status: "planned",
  isPaid: false,
  requiresApproval: true,
  createdAt: "2026-12-20T00:00:00Z",
  updatedAt: "2026-12-20T00:00:00Z",
  etag: "1",
  ...over,
});

test("columns and needs-you", () => {
  assert.equal(columnOf({ status: "running" }), "working");
  assert.equal(columnOf({ status: "blocked" }), "you");
  assert.equal(columnOf({ status: "skipped" }), "done");
  assert.equal(needsYou(task({ assignee: { type: "owner" } })), true);
  assert.equal(
    needsYou(task({ assignee: { type: "owner" }, status: "done" })),
    false,
  );
});

test("stats and search", () => {
  const s = stats([
    task({ id: "a", status: "done", estimatedCredits: 4 }),
    task({ id: "b", status: "running", estimatedCredits: 6 }),
    task({ id: "c", status: "waiting_for_you" }),
  ]);
  assert.deepEqual(s, { total: 3, done: 1, working: 1, you: 1, credits: 10 });
  assert.equal(
    matches(
      task({ checklist: [{ text: "Done when dates listed", isDone: false }] }),
      "dates",
    ),
    true,
  );
  assert.equal(matches(task({}), "video"), false);
});

test("tasks group under their criterion, unlinked last", () => {
  const c = { id: "c1", text: "Submit" } as Criterion;
  const g = byCriterion(
    [
      task({ id: "a", criterionId: "c1", status: "done" }),
      task({ id: "b" }),
      task({ id: "x", criterionId: "gone" }),
    ],
    [c],
  );
  assert.equal(g.length, 2);
  assert.equal(g[0]?.done, 1);
  assert.equal(g[1]?.criterion, null);
  assert.equal(g[1]?.tasks.length, 2);
});

test("timeline runs from today to the Goal's due date", () => {
  const now = Date.parse("2026-12-20T12:00:00Z");
  const span = timelineSpan(
    [task({ dueAt: "2026-12-28T09:00:00Z" })],
    "2027-01-05",
    now,
  );
  assert.ok(span.at(now) > 0 && span.at(now) < 0.1);
  assert.ok(span.at(Date.parse("2027-01-05T12:00:00")) > 0.9);
  assert.ok(span.ticks.length >= 2);
  assert.equal(viewOf("timeline"), "timeline");
  assert.equal(viewOf("nope"), "list");
});
