// Sorting and quick filters for the Pick list. Filter options come from the
// opportunities on screen, so only dimensions the data has are offered.
import type { Schema } from "@/lib/api/index.ts";

type Opportunity = Schema<"Opportunity">;

export type OppSort = "fit" | "deadline" | "value" | "easiest";

export const OPP_SORT_LABEL = {
  fit: "Best for you",
  deadline: "Closing soon",
  value: "Highest value",
  easiest: "Easiest first",
} as const satisfies Record<OppSort, string>;

const EFFORT_RANK = { low: 0, medium: 1, high: 2 } as const;
const LAST = Number.POSITIVE_INFINITY;

export function sortOpportunities(
  items: readonly Opportunity[],
  key: OppSort,
): Opportunity[] {
  const value = (o: Opportunity): number => {
    switch (key) {
      case "fit":
        return -o.fitPercent;
      case "deadline":
        return o.deadline ? new Date(o.deadline).getTime() : LAST;
      case "value":
        return o.value ? -o.value.amount : LAST;
      case "easiest":
        return o.effort ? EFFORT_RANK[o.effort] : LAST;
    }
  };
  return [...items].sort(
    (a, b) => value(a) - value(b) || b.fitPercent - a.fitPercent,
  );
}

export type OppFilters = {
  effort?: Schema<"EffortLevel">;
  difficulty?: Schema<"DifficultyLevel">;
  format?: Schema<"WorkFormat">;
};

export function matchesOpp(o: Opportunity, f: OppFilters): boolean {
  if (f.effort && o.effort !== f.effort) return false;
  if (f.difficulty && o.difficulty !== f.difficulty) return false;
  if (f.format && o.format !== f.format) return false;
  return true;
}

/** Distinct values present for a dimension, in a stable order. */
export function present<K extends keyof OppFilters>(
  items: readonly Opportunity[],
  key: K,
  order: readonly NonNullable<OppFilters[K]>[],
): NonNullable<OppFilters[K]>[] {
  const seen = new Set<string>(
    items
      .map((o) => o[key] as string | undefined)
      .filter((v): v is string => Boolean(v)),
  );
  return order.filter((value) => seen.has(value));
}
