import assert from "node:assert/strict";
import { test } from "node:test";
import type { Schema } from "../../../lib/api/index.ts";
import { goalPulse, isPrizeGoal, prizeLabel } from "./progress.ts";

const goal = (target: Schema<"Goal">["target"], extra = {}) =>
  ({
    id: "g",
    spaceId: "s",
    title: "t",
    target,
    dueOn: "2027-01-05",
    status: "planned",
    createdAt: "x",
    updatedAt: "x",
    etag: "1",
    ...extra,
  }) as Schema<"Goal">;

test("a prize goal is measured by steps, never as a share of the prize", () => {
  const g = goal({ unit: "USD", value: 400000 });
  assert.ok(isPrizeGoal(g));
  assert.equal(prizeLabel(g), "Prize up to US$400,000");
  assert.equal(goalPulse(g).label, "Not started");
  assert.equal(
    goalPulse(g, { done: 1, total: 4, criteria: true }).label,
    "1 of 4 met",
  );
  const p = goalPulse(g, { done: 2, total: 5, unit: "Tasks" });
  assert.equal(p.label, "2 of 5 Tasks done");
  assert.equal(p.share, 0.4);
});

test("an earning goal keeps its measure", () => {
  const g = goal(
    { unit: "covers_per_week", value: 40 },
    { progress: { unit: "covers_per_week", value: 10 } },
  );
  assert.equal(isPrizeGoal(g), false);
  assert.equal(goalPulse(g).label, "10 of 40");
});
