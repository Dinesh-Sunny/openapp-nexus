import assert from "node:assert/strict";
import { test } from "node:test";
import type { Schema } from "@/lib/api/index.ts";
import { matchesOpp, present, sortOpportunities } from "./sort.ts";

const o = (over: Partial<Schema<"Opportunity">>) =>
  ({
    id: "x",
    fitPercent: 0,
    eligibility: [],
    ...over,
  }) as Schema<"Opportunity">;

const a = o({
  id: "a",
  fitPercent: 90,
  deadline: "2027-01-10",
  effort: "high",
  format: "online",
});
const b = o({
  id: "b",
  fitPercent: 60,
  deadline: "2026-12-28",
  value: { amount: 25000, currency: "GBP" },
  effort: "low",
});
const c = o({ id: "c", fitPercent: 70 });

test("sorts by fit, deadline, value and effort with missing values last", () => {
  assert.deepEqual(
    sortOpportunities([a, b, c], "fit").map((x) => x.id),
    ["a", "c", "b"],
  );
  assert.deepEqual(
    sortOpportunities([a, b, c], "deadline").map((x) => x.id),
    ["b", "a", "c"],
  );
  assert.deepEqual(
    sortOpportunities([a, b, c], "value").map((x) => x.id),
    ["b", "a", "c"],
  );
  assert.deepEqual(
    sortOpportunities([a, b, c], "easiest").map((x) => x.id),
    ["b", "a", "c"],
  );
});

test("filters and present values", () => {
  assert.equal(matchesOpp(a, { format: "online" }), true);
  assert.equal(matchesOpp(b, { format: "online" }), false);
  assert.deepEqual(present([a, b, c], "effort", ["low", "medium", "high"]), [
    "low",
    "high",
  ]);
});
