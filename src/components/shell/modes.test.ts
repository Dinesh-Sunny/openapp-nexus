import assert from "node:assert/strict";
import { test } from "node:test";
import { MODES, modeForPath } from "./modes.ts";

test("mode follows the route", () => {
  assert.equal(modeForPath("/studio"), "win");
  assert.equal(modeForPath("/goals/abc"), "win");
  assert.equal(modeForPath("/get-hired"), "get_hired");
  assert.equal(modeForPath("/jobs"), "get_hired");
  assert.equal(modeForPath("/jobsearch"), "win");
});

test("each mode has four stages and a home", () => {
  for (const mode of Object.values(MODES)) {
    assert.equal(mode.stages.length, 4);
    assert.ok(mode.home.startsWith("/"));
  }
});
