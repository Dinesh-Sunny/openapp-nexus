import assert from "node:assert/strict";
import { test } from "node:test";
import { factLine, mergeRead } from "./merge.ts";

test("merges facts, adds new rules once, keeps the first bio", () => {
  const base = { facts: { city: "Leeds" }, rules: [] };
  const read = {
    facts: { city: "London", teamSize: 1 },
    rules: [
      {
        kind: "skip_topic" as const,
        text: "crypto",
        strength: "must" as const,
      },
    ],
    by: "simple-reader",
  };
  const once = mergeRead(base, read, "solo in London, skip crypto");
  assert.equal(once.profile.facts.city, "London");
  assert.equal(once.profile.rules.length, 1);
  assert.equal(once.profile.about, "solo in London, skip crypto");
  const twice = mergeRead(once.profile, read, "again");
  assert.equal(twice.profile.rules.length, 1);
  assert.equal(twice.profile.about, "solo in London, skip crypto");
  assert.equal(factLine(twice.profile), "London · Solo");
});
