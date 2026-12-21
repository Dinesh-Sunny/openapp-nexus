import assert from "node:assert/strict";
import { test } from "node:test";
import {
  agentName,
  type Run,
  runsByDay,
  stepKind,
  tokenTotals,
  traceSplit,
  waterfall,
} from "./runs.ts";

const run = (over: Partial<Run> = {}): Run =>
  ({
    id: "run_1",
    spaceId: "spc",
    agentId: "agt_LocalScout",
    kind: "plan",
    subject: { type: "goal", id: "gol" },
    modelVersion: "m",
    promptVersion: "p",
    status: "done",
    startedAt: "2026-12-20T10:00:00.000Z",
    endedAt: "2026-12-20T10:00:10.000Z",
    createdAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:00:10.000Z",
    etag: "e",
    ...over,
  }) as Run;

test("agent names read as words", () => {
  assert.equal(agentName("agt_LocalScout"), "Local scout");
  assert.equal(agentName("agt_Planner"), "Planner");
});

test("split and tokens only use what was recorded", () => {
  const steps = [
    {
      action: "a",
      because: "b",
      occurredAt: "2026-12-20T10:00:02.000Z",
      kind: "model",
      durationMs: 2000,
      tokens: { input: 100, output: 20 },
    },
    {
      action: "c",
      because: "d",
      occurredAt: "2026-12-20T10:00:05.000Z",
      tool: "x",
      durationMs: 3000,
    },
  ] as Run["steps"];
  const r = run({ steps });
  assert.deepEqual(traceSplit(r.steps ?? [], 10000), {
    totalMs: 10000,
    model: 2000,
    tools: 3000,
    other: 5000,
  });
  assert.deepEqual(tokenTotals(r), { input: 100, cached: 0, output: 20 });
  const second = r.steps?.[1];
  assert.ok(second);
  assert.equal(stepKind(second), "tool");
  assert.equal(
    traceSplit([{ action: "a", because: "b", occurredAt: "x" }]),
    undefined,
  );
  assert.equal(tokenTotals(run()), undefined);
  const lanes = waterfall(r);
  assert.equal(lanes[0]?.offsetMs, 0);
  assert.equal(lanes[1]?.offsetMs, 2000);
});

test("runs per day buckets by trigger", () => {
  const days = runsByDay(
    [run(), run({ kind: "generate" })],
    3,
    new Date("2026-12-20T12:00:00Z"),
  );
  assert.equal(days.length, 3);
  assert.deepEqual(days[2]?.counts, { check_in: 1, setup: 1 });
});
