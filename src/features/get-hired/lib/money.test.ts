import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPay, total } from "./money.ts";

test("pay shows pence exactly", () => {
  assert.equal(formatPay({ amount: 380, currency: "GBP" }), "£3.80");
});

test("totals only add one currency", () => {
  assert.deepEqual(
    total([
      { amount: 12, currency: "GBP" },
      { amount: 6, currency: "GBP" },
    ]),
    { amount: 18, currency: "GBP" },
  );
  assert.equal(
    total([
      { amount: 1, currency: "GBP" },
      { amount: 1, currency: "USD" },
    ]),
    null,
  );
  assert.equal(total([]), null);
});
