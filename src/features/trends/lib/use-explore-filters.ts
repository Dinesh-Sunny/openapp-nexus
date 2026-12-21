"use client";

import type { Route } from "next";
// Explore filters live in the URL, so a filtered view can be shared, reloaded
// and navigated with the back button.
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import type { ExploreFilters, FilterKey, SortKey } from "./facets.ts";
import { SORT_LABEL } from "./facets.ts";

export const LAST_EXPLORE_KEY = "openapp:last-explore";

/** Explore URL with the filters last used in this tab. */
export function lastExploreHref(): string {
  try {
    const query = sessionStorage.getItem(LAST_EXPLORE_KEY);
    return query ? `/trends?${query}` : "/trends";
  } catch {
    return "/trends";
  }
}

const FILTER_KEYS: readonly FilterKey[] = [
  "q",
  "family",
  "category",
  "subcategory",
  "effort",
  "difficulty",
  "time",
  "cost",
  "format",
  "audience",
  "tag",
];

export function useExploreFilters() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Remember the filtered view so a Trend page's back link returns to it.
  useEffect(() => {
    try {
      sessionStorage.setItem(LAST_EXPLORE_KEY, params.toString());
    } catch {
      // Storage can be unavailable (private mode); the back link then shows all.
    }
  }, [params]);

  const filters = useMemo(() => {
    const out: Record<string, string> = {};
    for (const key of FILTER_KEYS) {
      const value = params.get(key);
      if (value) out[key] = value;
    }
    return out as ExploreFilters;
  }, [params]);

  const sortParam = params.get("sort");
  const sort: SortKey | undefined =
    sortParam && sortParam in SORT_LABEL ? (sortParam as SortKey) : undefined;
  const fitParam = params.get("fit") ?? undefined;
  // Which shelf: competitions (one deadline, one prize), earning streams
  // (always open, paid each month) or both.
  const shelfParam = params.get("shelf");
  const shelf: "competitions" | "streams" | "all" =
    shelfParam === "streams" || shelfParam === "all"
      ? shelfParam
      : "competitions";

  const update = useCallback(
    (
      changes: Partial<
        Record<FilterKey | "sort" | "fit" | "shelf", string | undefined>
      >,
    ) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      if ("category" in changes && !("subcategory" in changes))
        next.delete("subcategory");
      if ("family" in changes) {
        next.delete("category");
        next.delete("subcategory");
      }
      const query = next.toString();
      router.replace((query ? `${pathname}?${query}` : pathname) as Route, {
        scroll: false,
      });
    },
    [params, pathname, router],
  );

  const clear = useCallback(
    () => router.replace(pathname as Route, { scroll: false }),
    [pathname, router],
  );

  return { filters, sort, fit: fitParam, shelf, update, clear };
}
