import assert from "node:assert/strict";
import test from "node:test";
import type { TrendRecord, WinPostRecord } from "./schema.ts";
import { liveTrendStats } from "./stats.ts";

const NOW = Date.parse("2026-12-20T12:00:00Z");
const daysAgo = (n: number) => new Date(NOW - n * 86_400_000).toISOString();
const post = (id: string, ago: number, claim = "press") =>
  ({
    id,
    trendId: "t1",
    postedAt: daysAgo(ago),
    claimSource: claim,
  }) as unknown as WinPostRecord;
const trend = {
  id: "t1",
  winCount: 99,
  growthPercent: 100,
  verifiedPercent: 0,
} as unknown as TrendRecord;

test("live stats come from the posts, not the stored numbers", () => {
  const posts = [
    post("a", 2),
    post("b", 10, "self_claim"),
    post("c", 40),
    post("d", 45),
  ];
  assert.deepEqual(liveTrendStats(trend, posts, NOW), {
    winCount: 4,
    growthPercent: 0,
    verifiedPercent: 75,
  });
});

test("growth moves with today: no recent wins means a drop", () => {
  const posts = [post("a", 35), post("b", 50)];
  assert.equal(liveTrendStats(trend, posts, NOW).growthPercent, -100);
});

test("no posts: zero wins, zero growth", () => {
  assert.deepEqual(liveTrendStats(trend, [], NOW), {
    winCount: 0,
    growthPercent: 0,
    verifiedPercent: 0,
  });
});
