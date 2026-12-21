import assert from "node:assert/strict";
import { test } from "node:test";
import { readFitText } from "./read-text.ts";

test("reads facts and rules from a natural sentence", () => {
  const read = readFitText(
    "I'm Dinesh, a solo developer in London, 34 years old, no company. Online only, skip crypto, prizes over £1k.",
  );
  assert.equal(read.facts.name, "Dinesh");
  assert.equal(read.facts.age, 34);
  assert.equal(read.facts.role, "working");
  assert.equal(read.facts.teamSize, 1);
  assert.equal(read.facts.hasCompany, false);
  assert.equal(read.facts.city, "London");
  assert.deepEqual(
    read.rules.map((r) => r.kind),
    ["online_only", "skip_topic", "min_prize"],
  );
  assert.equal(read.rules[1]?.text, "crypto");
  assert.deepEqual(read.rules[2]?.amount, { amount: 100000, currency: "GBP" });
});

test("leaves unclear words alone", () => {
  const read = readFitText("hello there");
  assert.deepEqual(read.facts, {});
  assert.deepEqual(read.rules, []);
});
