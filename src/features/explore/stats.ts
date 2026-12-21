// Live Trend numbers, recomputed from the win posts on every read so they are
// never stale: wins, growth (last 30 days vs the 30 before, as of today) and
// the share confirmed by a source other than the winner's own claim. Same
// rules as scripts/explore/validate.ts.
import type { TrendRecord, WinPostRecord } from "./schema.ts";

const DAY_MS = 86_400_000;

const round1 = (n: number) => Math.round(n * 10) / 10;

export function liveTrendStats(
  trend: TrendRecord,
  posts: readonly WinPostRecord[],
  now: number = Date.now(),
): Pick<TrendRecord, "winCount" | "growthPercent" | "verifiedPercent"> {
  const own = posts.filter((p) => p.trendId === trend.id);
  const age = (p: WinPostRecord) => (now - Date.parse(p.postedAt)) / DAY_MS;
  const last30 = own.filter((p) => age(p) < 30).length;
  const prev30 = own.filter((p) => age(p) >= 30 && age(p) < 60).length;
  const growthPercent =
    prev30 === 0
      ? last30 === 0
        ? 0
        : 100
      : round1(((last30 - prev30) / prev30) * 100);
  const verifiedPercent =
    own.length === 0
      ? 0
      : Math.round(
          (own.filter((p) => p.claimSource !== "self_claim").length /
            own.length) *
            100,
        );
  return { winCount: own.length, growthPercent, verifiedPercent };
}

export function withLiveStats(
  trends: readonly TrendRecord[],
  posts: readonly WinPostRecord[],
  now: number = Date.now(),
): TrendRecord[] {
  return trends.map((t) => ({ ...t, ...liveTrendStats(t, posts, now) }));
}
