import assert from "node:assert/strict";
import { test } from "node:test";
import { closesLabel, daysLeft, formatMoney } from "./format.ts";

const now = new Date("2026-12-20T12:00:00Z");

test("days left counts whole days and goes negative after the deadline", () => {
  assert.equal(daysLeft("2026-12-26T12:00:00Z", now), 6);
  assert.equal(daysLeft("2026-12-19T12:00:00Z", now), -1);
});

test("closes label covers open, today, one day, many days and closed", () => {
  assert.equal(closesLabel(undefined, now), "Always open");
  assert.equal(closesLabel("2026-12-20T18:00:00Z", now), "1 day left");
  assert.equal(closesLabel("2026-12-20T12:00:00Z", now), "Closes today");
  assert.equal(closesLabel("2026-12-26T12:00:00Z", now), "6 days left");
  assert.equal(closesLabel("2026-12-01T12:00:00Z", now), "Closed");
});

test("money formats compactly and handles a missing value", () => {
  assert.equal(formatMoney({ amount: 1000000, currency: "GBP" }), "£10k");
  assert.equal(formatMoney(undefined), "-");
});
