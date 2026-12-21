import assert from "node:assert/strict";
import { test } from "node:test";
import { scoreBand } from "./score.ts";

test("bands the score against the peer average with a small dead zone", () => {
  assert.equal(scoreBand(42, 61), "behind");
  assert.equal(scoreBand(60, 61), "level");
  assert.equal(scoreBand(66, 61), "level");
  assert.equal(scoreBand(80, 61), "ahead");
});
