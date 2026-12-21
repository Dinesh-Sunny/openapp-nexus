import assert from "node:assert/strict";
import { test } from "node:test";
import type { Schema } from "@/lib/api/index.ts";
import {
  costBucket,
  facetOptions,
  matches,
  sortTrends,
  timeBucket,
} from "./facets.ts";

const t = (over: Partial<Schema<"Trend">>): Schema<"Trend"> => ({
  id: over.id ?? "t",
  title: "Trend",
  outcomeFamily: "money",
  winCount: 1,
  typicalResult: { value: { value: 1, unit: "GBP" }, label: "typical" },
  growthPercent: 0,
  patterns: [],
  suggestedTemplateIds: [],
  createdAt: "",
  updatedAt: "",
  ...over,
});

const hack = t({
  id: "a",
  title: "AI hackathon prizes",
  category: "Competitions",
  subcategory: "AI hackathons",
  effort: "medium",
  typicalDays: 3,
  winCount: 40,
  tags: ["ai"],
  formats: ["online"],
});
const credits = t({
  id: "b",
  title: "AI startup credits",
  outcomeFamily: "savings",
  category: "Credits",
  effort: "low",
  typicalDays: 14,
  winCount: 90,
  typicalCost: { amount: 0, currency: "GBP" },
});
const users = t({
  id: "c",
  title: "First 100 users",
  outcomeFamily: "customers",
  winCount: 10,
});

test("buckets time and cost", () => {
  assert.equal(timeBucket(3), "week");
  assert.equal(timeBucket(20), "month");
  assert.equal(timeBucket(60), "longer");
  assert.equal(timeBucket(undefined), undefined);
  assert.equal(costBucket({ amount: 0, currency: "GBP" }), "free");
  assert.equal(costBucket({ amount: 4000, currency: "GBP" }), "low");
  assert.equal(costBucket({ amount: 25000, currency: "GBP" }), "more");
});

test("filters combine, search covers title, category and tags", () => {
  assert.equal(matches(hack, { q: "hackathon" }), true);
  assert.equal(matches(hack, { q: "AI", effort: "low" }), false);
  assert.equal(matches(credits, { family: "savings", cost: "free" }), true);
  assert.equal(matches(hack, { format: "online", tag: "ai" }), true);
  assert.equal(matches(users, { effort: "low" }), false);
});

test("sorting puts missing values last", () => {
  assert.deepEqual(
    sortTrends([users, hack, credits], "easiest").map((x) => x.id),
    ["b", "a", "c"],
  );
  assert.deepEqual(
    sortTrends([users, hack, credits], "wins").map((x) => x.id),
    ["b", "a", "c"],
  );
  assert.deepEqual(
    sortTrends([users, hack, credits], "fastest").map((x) => x.id),
    ["a", "b", "c"],
  );
});

test("facet counts ignore their own filter but respect the others", () => {
  const facets = facetOptions([hack, credits, users], { effort: "low" });
  assert.deepEqual(facets.effort.map((o) => o.value).sort(), ["low", "medium"]);
  assert.deepEqual(
    facets.categories.map((c) => c.category),
    ["Credits"],
  );
});
