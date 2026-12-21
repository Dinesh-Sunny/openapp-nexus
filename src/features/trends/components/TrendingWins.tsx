"use client";

import { ArrowRightIcon, TrendingUpIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
// Trending wins on Studio home: the top Trends by wins, with a filter for the
// outcome families that actually have trends, and a way into Explore.
import {
  compareFit,
  evaluate,
  fromOpportunity,
  fromTrend,
  hasProfile,
  loadUniverse,
  useFitProfile,
} from "@/features/fit/client";
import { useApi } from "@/hooks/use-api";
import { useEventMarks } from "@/lib/event-marks";
import { sortTrends } from "../lib/facets.ts";
import {
  OUTCOME_LOOKS,
  OUTCOME_ORDER,
  type OutcomeFamily,
} from "../lib/looks.ts";
import { type OpenSummary, TrendCard } from "./TrendCard.tsx";

const HOME_LIMIT = 6;

export function TrendingWins() {
  const [family, setFamily] = useState<OutcomeFamily | null>(null);
  const trends = useApi(loadUniverse, [], "We could not load trends.");
  const all = trends.phase === "done" ? trends.data.trends : [];
  const opportunities =
    trends.phase === "done" ? trends.data.opportunities : [];
  const marks = useEventMarks();
  const families = useMemo(
    () =>
      OUTCOME_ORDER.filter((key) =>
        all.some((trend) => trend.outcomeFamily === key),
      ),
    [all],
  );
  const { profile } = useFitProfile();
  const personal = hasProfile(profile);
  const fits = useMemo(
    () => new Map(all.map((t) => [t.id, evaluate(fromTrend(t), profile)])),
    [all, profile],
  );
  // Live per trend: open events (not closed, not hidden) and how many you
  // qualify for. Same rules as Explore, so the numbers match there.
  const open = useMemo(() => {
    const now = Date.now();
    const out = new Map<string, OpenSummary>();
    for (const o of opportunities) {
      if (!o.trendId || marks[o.id] === "hidden") continue;
      if (o.deadline && Date.parse(o.deadline) < now) continue;
      const entry = out.get(o.trendId) ?? { total: 0, qualify: 0 };
      entry.total += 1;
      if (evaluate(fromOpportunity(o), profile).status === "qualify")
        entry.qualify += 1;
      out.set(o.trendId, entry);
    }
    return out;
  }, [opportunities, marks, profile]);
  // Ranked by what you can enter now: most you qualify for, then most open,
  // then your fit, then wins.
  const ranked = useMemo(() => {
    const sorted = sortTrends(all, "wins");
    const q = (id: string) => open.get(id)?.qualify ?? 0;
    const n = (id: string) => open.get(id)?.total ?? 0;
    return sorted.sort((a, b) => {
      const fa = fits.get(a.id);
      const fb = fits.get(b.id);
      return (
        (personal ? q(b.id) - q(a.id) : 0) ||
        n(b.id) - n(a.id) ||
        (personal && fa && fb ? compareFit(fa, fb) : 0)
      );
    });
  }, [all, open, fits, personal]);
  const shown = ranked
    .filter((trend) => !family || trend.outcomeFamily === family)
    .slice(0, HOME_LIMIT);
  const familyCount = (key: OutcomeFamily | null) =>
    all.filter((t) => !key || t.outcomeFamily === key).length;
  const exploreHref = family ? `/trends?family=${family}` : "/trends";

  return (
    <section aria-labelledby="trending-wins" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <h2 id="trending-wins" className="text-base font-medium">
            {personal ? "Best wins for you" : "Trending wins"}
          </h2>
          <Link
            href="/fit"
            className="text-xs text-primary hover:underline focus-ring"
          >
            {personal
              ? "Matched to your profile · Edit"
              : "Tell us about you to see what you qualify for"}
          </Link>
        </div>
        {families.length > 1 ? (
          <fieldset className="flex flex-wrap gap-1.5">
            <legend className="sr-only">Filter by outcome</legend>
            {[null, ...families].map((key) => (
              <Button
                key={key ?? "all"}
                type="button"
                size="sm"
                variant={family === key ? "default" : "outline"}
                aria-pressed={family === key}
                className="rounded-full"
                onClick={() => setFamily(key)}
              >
                {key ? OUTCOME_LOOKS[key].label : "All"}
                <span className="tabular-nums opacity-70">
                  {familyCount(key)}
                </span>
              </Button>
            ))}
          </fieldset>
        ) : null}
      </div>
      {trends.phase === "loading" ? (
        <ListSkeleton
          rows={3}
          label="Loading trending wins"
          className="@2xl:grid-cols-3"
          rowClassName="h-48 rounded-2xl"
        />
      ) : null}
      {trends.phase === "error" ? (
        <ErrorState message={trends.message} onRetry={trends.retry} />
      ) : null}
      {trends.phase === "done" && all.length === 0 ? (
        <EmptyState
          icon={<TrendingUpIcon className="size-6" />}
          title="No trending wins yet"
          description="When people post their wins, we merge them here so you can see what is working right now."
        />
      ) : null}
      {shown.length > 0 ? (
        <>
          <div className="motion-stagger grid grid-cols-1 gap-3 @2xl:grid-cols-3">
            {shown.map((trend) => (
              <TrendCard
                key={trend.id}
                trend={trend}
                fit={personal ? fits.get(trend.id) : undefined}
                open={open.get(trend.id)}
              />
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="self-center"
            nativeButton={false}
            render={<Link href={exploreHref as Route} />}
          >
            Explore all trends
            <ArrowRightIcon aria-hidden />
          </Button>
        </>
      ) : null}
    </section>
  );
}
