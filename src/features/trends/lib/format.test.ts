import assert from "node:assert/strict";
import { test } from "node:test";
import { formatGrowth, formatMeasure, hasAmount } from "./format.ts";

test("formats money units as currency and others as value plus unit", () => {
  assert.equal(formatMeasure({ value: 4200, unit: "GBP" }), "£4.2k");
  assert.equal(formatMeasure({ value: 21, unit: "days" }), "21 days");
  assert.equal(formatMeasure({ value: 3, unit: "" }), "3");
});

test("growth carries its sign", () => {
  assert.equal(formatGrowth(38.4), "+38%");
  assert.equal(formatGrowth(-5), "-5%");
  assert.equal(formatGrowth(0), "0%");
});

test("hasAmount is false only for a zero with no unit", () => {
  assert.equal(hasAmount({ value: 0, unit: "" }), false);
  assert.equal(hasAmount({ value: 0, unit: "USD" }), true);
  assert.equal(hasAmount({ value: 5000, unit: "GBP" }), true);
});
