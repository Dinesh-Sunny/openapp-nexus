import assert from "node:assert/strict";
import { test } from "node:test";
import { meterTotals, recordUsage, withMeter } from "./meter.ts";
import { costUsd, creditsFor, wholeCreditsDue } from "./pricing.ts";

test("cost uses fresh, cached and output token prices", () => {
  const usd = costUsd({
    model: "accounts/fireworks/models/glm-5p3-flash",
    inputTokens: 1_000_000,
    cachedInputTokens: 500_000,
    outputTokens: 1_000_000,
  });
  // 0.5M × 0.15 + 0.5M × 0.03 + 1M × 0.5
  assert.equal(Number(usd.toFixed(4)), 0.59);
});

test("credits apply the markup", () => {
  // $1 × 0.8 × 2 = £1.60 = 40 credits at £0.04
  assert.equal(Number(creditsFor(1).toFixed(6)), 40);
});

test("small calls settle on the running total, never over-charging", () => {
  // 25,000 micros = $0.025 = 1 credit
  let total = 0;
  let charged = 0;
  for (let i = 0; i < 100; i++) {
    const next = total + 1_000; // $0.001 each
    charged += wholeCreditsDue(total, next);
    total = next;
  }
  // $0.10 total = 4 credits
  assert.equal(charged, 4);
});

test("meter counts calls made inside its work only", async () => {
  recordUsage({
    model: "x",
    inputTokens: 1,
    cachedInputTokens: 0,
    outputTokens: 1,
  });
  const { meter } = await withMeter(async () => {
    await Promise.resolve();
    recordUsage({
      model: "accounts/fireworks/models/deepseek-v4p1-flash",
      inputTokens: 1000,
      cachedInputTokens: 0,
      outputTokens: 1000,
    });
  });
  const t = meterTotals(meter);
  assert.equal(t.calls, 1);
  assert.equal(t.tokens, 2000);
});
