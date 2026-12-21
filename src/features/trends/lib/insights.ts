// Insights computed from a Trend's win posts and opportunities. Every number
// on the Trend page comes from here, never typed: wins over time, prize
// spread, team sizes, regions and the next deadlines.
import type { Schema } from "@/lib/api/index.ts";

type WinPost = Schema<"WinPost">;
const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;

/** Wins per week for the last `weeks` weeks, oldest first. */
export function weeklyWins(
  posts: readonly WinPost[],
  weeks = 12,
  now = new Date(),
): number[] {
  const counts = new Array<number>(weeks).fill(0);
  for (const post of posts) {
    const age = now.getTime() - new Date(post.postedAt).getTime();
    const index = weeks - 1 - Math.floor(age / WEEK_MS);
    if (age >= 0 && index >= 0) counts[index] = (counts[index] ?? 0) + 1;
  }
  return counts;
}

export type PrizeSpread = {
  currency: string;
  values: number[];
  min: number;
  median: number;
  max: number;
};

/** Spread of amounts won (minor units), in the most common currency; null below 3 values. */
export function prizeSpread(posts: readonly WinPost[]): PrizeSpread | null {
  const byCurrency = new Map<string, number[]>();
  for (const post of posts) {
    if (!post.resultValue || post.resultValue.amount <= 0) continue;
    const list = byCurrency.get(post.resultValue.currency) ?? [];
    list.push(post.resultValue.amount);
    byCurrency.set(post.resultValue.currency, list);
  }
  const [currency, values] =
    [...byCurrency.entries()].sort((a, b) => b[1].length - a[1].length)[0] ??
    [];
  if (!currency || !values || values.length < 3) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2
      ? (sorted[mid] as number)
      : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
  return {
    currency,
    values: sorted,
    min: sorted[0] as number,
    median,
    max: sorted[sorted.length - 1] as number,
  };
}

export type TeamBucket = "solo" | "small" | "large";
export const TEAM_LABEL = {
  solo: "Solo",
  small: "2 to 3 people",
  large: "4 or more",
} as const satisfies Record<TeamBucket, string>;

/** How big the winning teams were; null when fewer than 3 posts say. */
export function teamSizes(
  posts: readonly WinPost[],
): Record<TeamBucket, number> | null {
  const counts: Record<TeamBucket, number> = { solo: 0, small: 0, large: 0 };
  let known = 0;
  for (const post of posts) {
    const size = post.attributes?.teamSize;
    if (!size) continue;
    known++;
    counts[size === 1 ? "solo" : size <= 3 ? "small" : "large"]++;
  }
  return known >= 3 ? counts : null;
}

/** Regions the wins came from, most first; empty when posts do not say. */
export function regionCounts(
  posts: readonly WinPost[],
): { region: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    const region = post.attributes?.region;
    if (region) counts.set(region, (counts.get(region) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([region, count]) => ({ region, count }))
    .sort((a, b) => b.count - a.count || a.region.localeCompare(b.region));
}

/** Open opportunities by deadline, soonest first, closed ones dropped. */
export function upcoming(
  opportunities: readonly Schema<"Opportunity">[],
  now = new Date(),
): Schema<"Opportunity">[] {
  return opportunities
    .filter(
      (o) =>
        !o.deadline || new Date(o.deadline).getTime() >= now.getTime() - DAY_MS,
    )
    .sort(
      (a, b) =>
        (a.deadline
          ? new Date(a.deadline).getTime()
          : Number.POSITIVE_INFINITY) -
        (b.deadline
          ? new Date(b.deadline).getTime()
          : Number.POSITIVE_INFINITY),
    );
}
