import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultAgent } from "./agent-settings.ts";
import {
  activityLog,
  dialGroups,
  memoryGroups,
  monitorView,
  toolRisk,
} from "./agent-views.ts";
import type { Run } from "./runs.ts";

const run = (over: Partial<Run>): Run =>
  ({
    id: "run_a",
    spaceId: "s",
    agentId: "agt_Scout",
    kind: "task",
    subject: { type: "goal", id: "g" },
    modelVersion: "m",
    promptVersion: "p",
    status: "done",
    startedAt: "2026-12-20T10:00:00.000Z",
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:00:00.000Z",
    etag: "1",
    ...over,
  }) as Run;

const step = (action: string, at: string, extra = {}) => ({
  action,
  because: "b",
  occurredAt: at,
  ...extra,
});

test("monitor: a live run's last step is current, the rest are done", () => {
  const v = monitorView(
    run({
      status: "running",
      steps: [
        step("a", "2026-12-20T10:00:01.000Z"),
        step("b", "2026-12-20T10:00:02.000Z"),
      ],
    }),
  );
  assert.equal(v.current?.action, "b");
  assert.deepEqual(
    v.done.map((s) => s.action),
    ["a"],
  );
  assert.equal(v.currentSince, "2026-12-20T10:00:01.000Z");
  const idle = monitorView(run({ steps: [step("a", "x")] }));
  assert.equal(idle.current, null);
  assert.equal(idle.done.length, 1);
});

test("activity log: helper runs get their own lane in the parent's group", () => {
  const groups = activityLog([
    run({
      id: "p",
      summary: "Research",
      steps: [
        step("Read the rules", "2026-12-20T10:00:01.000Z", {
          tool: "read_page",
        }),
      ],
    }),
    run({
      id: "c",
      agentId: "agt_RulesReader",
      parentRunId: "p",
      steps: [step("Pulled 9 rules", "2026-12-20T10:00:02.000Z")],
    }),
  ]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0]?.title, "Research");
  assert.deepEqual(
    groups[0]?.events.map((e) => [e.who, e.lane, e.chip]),
    [
      ["Scout", 0, "read_page"],
      ["Rules reader", 1, undefined],
    ],
  );
});

test("dial: money never runs alone; risky asks; safe runs alone above Always ask", () => {
  const s = defaultAgent("Scout");
  s.tools = [
    { id: "web_search", label: "Search the web", on: true },
    { id: "send_email", label: "Send email", needsYes: true, on: true },
    { id: "pay_fee", label: "Pay the entry fee", on: true },
    { id: "off", label: "Off tool", on: false },
  ];
  const pay = s.tools.find((t) => t.id === "pay_fee");
  assert.ok(pay);
  assert.equal(toolRisk(pay), "money");
  const ask = dialGroups(s, "always_ask");
  assert.equal(ask.alone.length, 0);
  assert.equal(ask.asks.length, 3);
  const risky = dialGroups(s, "if_risky");
  assert.deepEqual(
    risky.alone.map((t) => t.id),
    ["web_search"],
  );
  assert.deepEqual(
    risky.asks.map((t) => t.id),
    ["send_email", "pay_fee"],
  );
});

test("memory groups keep a fixed order and treat no category as Goal", () => {
  const g = memoryGroups([
    { id: "1", text: "solo", source: "You" },
    { id: "2", text: "short", source: "You", category: "preference" },
  ]);
  assert.deepEqual(
    g.map((x) => x.category),
    ["preference", "goal"],
  );
  assert.equal(memoryGroups([], "work").length, 0);
});
