import assert from "node:assert/strict";
import { test } from "node:test";
import type { Schema } from "@/lib/api/index.ts";
import {
  prizeSpread,
  regionCounts,
  teamSizes,
  upcoming,
  weeklyWins,
} from "./insights.ts";

const now = new Date("2026-12-20T12:00:00Z");
const post = (over: Partial<Schema<"WinPost">>) =>
  ({ postedAt: "2026-12-19T00:00:00Z", ...over }) as Schema<"WinPost">;

test("weekly wins buckets by week, newest last", () => {
  const counts = weeklyWins(
    [
      post({}),
      post({ postedAt: "2026-12-10T00:00:00Z" }),
      post({ postedAt: "2025-01-01T00:00:00Z" }),
    ],
    4,
    now,
  );
  assert.deepEqual(counts, [0, 0, 1, 1]);
});

test("prize spread needs 3 values in one currency", () => {
  const usd = (amount: number) =>
    post({ resultValue: { amount, currency: "USD" } });
  assert.equal(prizeSpread([usd(100), usd(200)]), null);
  const spread = prizeSpread([
    usd(600000),
    usd(200000),
    usd(1000000),
    post({ resultValue: { amount: 5, currency: "EUR" } }),
  ]);
  assert.equal(spread?.currency, "USD");
  assert.equal(spread?.median, 600000);
  assert.equal(spread?.max, 1000000);
});

test("team sizes and regions only from what posts state", () => {
  const sizes = teamSizes([
    post({ attributes: { teamSize: 1 } }),
    post({ attributes: { teamSize: 3 } }),
    post({ attributes: { teamSize: 5 } }),
    post({}),
  ]);
  assert.deepEqual(sizes, { solo: 1, small: 1, large: 1 });
  assert.equal(teamSizes([post({ attributes: { teamSize: 2 } })]), null);
  assert.deepEqual(
    regionCounts([
      post({ attributes: { region: "India" } }),
      post({ attributes: { region: "India" } }),
    ]),
    [{ region: "India", count: 2 }],
  );
});

test("upcoming drops closed and sorts by deadline", () => {
  const o = (id: string, deadline?: string) =>
    ({ id, deadline }) as Schema<"Opportunity">;
  assert.deepEqual(
    upcoming(
      [
        o("late", "2027-02-01"),
        o("closed", "2026-11-01"),
        o("soon", "2026-12-28"),
        o("open"),
      ],
      now,
    ).map((x) => x.id),
    ["soon", "late", "open"],
  );
});
