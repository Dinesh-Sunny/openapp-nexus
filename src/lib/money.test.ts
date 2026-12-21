import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMoney, toMajor } from "./money.ts";

test("money is stored in minor units", () => {
  assert.equal(toMajor({ amount: 13200, currency: "GBP" }), 132);
  assert.equal(formatMoney({ amount: 380, currency: "GBP" }), "£3.80");
  assert.equal(
    formatMoney({ amount: 40000000, currency: "USD" }, { compact: true }),
    "US$400k",
  );
  assert.equal(formatMoney(undefined), "-");
});
