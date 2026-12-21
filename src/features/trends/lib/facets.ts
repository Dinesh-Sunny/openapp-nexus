// Explore filters and sorting. Facet options and counts are derived from the
// Trends themselves, so new categories, tags and audiences found by the data
// agents show up without code changes. Fixed scales (effort, difficulty,
// time, cost) are registries keyed by the contract enums.
import type { Schema } from "@/lib/api/index.ts";
import type { OutcomeFamily } from "./looks.ts";

type Trend = Schema<"Trend">;
export type Effort = Schema<"EffortLevel">;
export type Difficulty = Schema<"DifficultyLevel">;
export type WorkFormat = Schema<"WorkFormat">;

export const EFFORT_LABEL = {
  low: "Easy win",
  medium: "Some effort",
  high: "Big effort",
} as const satisfies Record<Effort, string>;

export const DIFFICULTY_LABEL = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
} as const satisfies Record<Difficulty, string>;

export const FORMAT_LABEL = {
  online: "Online",
  in_person: "In person",
  hybrid: "Hybrid",
} as const satisfies Record<WorkFormat, string>;

export type TimeBucket = "week" | "month" | "longer";
export const TIME_LABEL = {
  week: "Within a week",
  month: "Within a month",
  longer: "Longer",
} as const satisfies Record<TimeBucket, string>;

export type CostBucket = "free" | "low" | "more";
export const COST_LABEL = {
  free: "Free",
  low: "Under 100",
  more: "100 or more",
} as const satisfies Record<CostBucket, string>;

export function timeBucket(days: number | undefined): TimeBucket | undefined {
  if (days === undefined) return undefined;
  if (days <= 7) return "week";
  if (days <= 31) return "month";
  return "longer";
}

export function costBucket(
  cost: Schema<"Money"> | undefined,
): CostBucket | undefined {
  if (!cost) return undefined;
  if (cost.amount === 0) return "free";
  return cost.amount < 10_000 ? "low" : "more";
}

export type ExploreFilters = {
  q?: string;
  family?: OutcomeFamily;
  category?: string;
  subcategory?: string;
  effort?: Effort;
  difficulty?: Difficulty;
  time?: TimeBucket;
  cost?: CostBucket;
  format?: WorkFormat;
  audience?: string;
  tag?: string;
};

export type FilterKey = keyof ExploreFilters;

export function matches(trend: Trend, f: ExploreFilters): boolean {
  if (f.q) {
    const needle = f.q.toLowerCase();
    const hay = [
      trend.title,
      trend.category,
      trend.subcategory,
      ...(trend.tags ?? []),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!hay.includes(needle)) return false;
  }
  if (f.family && trend.outcomeFamily !== f.family) return false;
  if (f.category && trend.category !== f.category) return false;
  if (f.subcategory && trend.subcategory !== f.subcategory) return false;
  if (f.effort && trend.effort !== f.effort) return false;
  if (f.difficulty && trend.difficulty !== f.difficulty) return false;
  if (f.time && timeBucket(trend.typicalDays) !== f.time) return false;
  if (f.cost && costBucket(trend.typicalCost) !== f.cost) return false;
  if (f.format && !(trend.formats ?? []).includes(f.format)) return false;
  if (f.audience && !(trend.audiences ?? []).includes(f.audience)) return false;
  if (f.tag && !(trend.tags ?? []).includes(f.tag)) return false;
  return true;
}

export type SortKey =
  "fit" | "wins" | "growth" | "easiest" | "fastest" | "cheapest" | "verified";

export const SORT_LABEL = {
  fit: "Best for you",
  wins: "Most wins",
  growth: "Growing fastest",
  easiest: "Easiest first",
  fastest: "Quickest result",
  cheapest: "Lowest cost",
  verified: "Best verified",
} as const satisfies Record<SortKey, string>;

const EFFORT_RANK = { low: 0, medium: 1, high: 2 } as const satisfies Record<
  Effort,
  number
>;
const LAST = Number.POSITIVE_INFINITY;

/** Sorts a copy; Trends missing the sorted value go last, ties by win count. */
export function sortTrends(trends: readonly Trend[], key: SortKey): Trend[] {
  const value = (t: Trend): number => {
    switch (key) {
      case "fit":
      case "wins":
        return -t.winCount;
      case "growth":
        return -t.growthPercent;
      case "easiest":
        return t.effort ? EFFORT_RANK[t.effort] : LAST;
      case "fastest":
        return t.typicalDays ?? LAST;
      case "cheapest":
        return t.typicalCost?.amount ?? LAST;
      case "verified":
        return t.verifiedPercent === undefined ? LAST : -t.verifiedPercent;
    }
  };
  return [...trends].sort(
    (a, b) => value(a) - value(b) || b.winCount - a.winCount,
  );
}

export type FacetOption = { value: string; label: string; count: number };

function countBy(
  trends: readonly Trend[],
  pick: (t: Trend) => readonly string[],
) {
  const counts = new Map<string, number>();
  for (const trend of trends) {
    for (const key of new Set(pick(trend)))
      counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function options(
  counts: Map<string, number>,
  label: (key: string) => string,
): FacetOption[] {
  return [...counts.entries()]
    .map(([value, count]) => ({ value, label: label(value), count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

const one = <T extends string>(value: T | undefined): T[] =>
  value ? [value] : [];

/** Category tree (category > subcategories) with counts, inside the current family. */
export function categoryTree(trends: readonly Trend[]) {
  const tree = new Map<string, Map<string, number>>();
  const totals = new Map<string, number>();
  for (const trend of trends) {
    if (!trend.category) continue;
    totals.set(trend.category, (totals.get(trend.category) ?? 0) + 1);
    const subs = tree.get(trend.category) ?? new Map<string, number>();
    if (trend.subcategory)
      subs.set(trend.subcategory, (subs.get(trend.subcategory) ?? 0) + 1);
    tree.set(trend.category, subs);
  }
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([category, count]) => ({
      category,
      count,
      subcategories: options(tree.get(category) ?? new Map(), (key) => key),
    }));
}

/** Options for every facet, counted over Trends that pass all other filters. */
export function facetOptions(trends: readonly Trend[], f: ExploreFilters) {
  const without = (key: FilterKey) =>
    trends.filter((t) => matches(t, { ...f, [key]: undefined }));
  return {
    effort: options(
      countBy(without("effort"), (t) => one(t.effort)),
      (k) => EFFORT_LABEL[k as Effort],
    ),
    difficulty: options(
      countBy(without("difficulty"), (t) => one(t.difficulty)),
      (k) => DIFFICULTY_LABEL[k as Difficulty],
    ),
    time: options(
      countBy(without("time"), (t) => one(timeBucket(t.typicalDays))),
      (k) => TIME_LABEL[k as TimeBucket],
    ),
    cost: options(
      countBy(without("cost"), (t) => one(costBucket(t.typicalCost))),
      (k) => COST_LABEL[k as CostBucket],
    ),
    format: options(
      countBy(without("format"), (t) => t.formats ?? []),
      (k) => FORMAT_LABEL[k as WorkFormat],
    ),
    audience: options(
      countBy(without("audience"), (t) => t.audiences ?? []),
      (k) => k,
    ),
    tag: options(
      countBy(without("tag"), (t) => t.tags ?? []),
      (k) => k,
    ),
    categories: categoryTree(
      trends.filter((t) =>
        matches(t, { ...f, category: undefined, subcategory: undefined }),
      ),
    ),
  };
}
