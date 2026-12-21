"use client";

// Trend page (Win · Discover). Lists first, like Dribbble job boards: a flat
// hero with the key numbers in one line, then Open now (default), Wins and How
// to win (steps plus the charts). The active tab lives in ?tab=.
import { ChevronRightIcon, CompassIcon, TrophyIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DetailSkeleton, EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  evaluate,
  FitReasons,
  fromTrend,
  useFitProfile,
} from "@/features/fit/client";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import { lastExploreHref } from "../lib/use-explore-filters.ts";
import { FactsCard } from "./trend/FactsCard.tsx";
import { Panel } from "./trend/Panel.tsx";
import { PatternSteps } from "./trend/PatternSteps.tsx";
import { DeadlineTimeline } from "./trend/sections/DeadlineTimeline.tsx";
import { PrizeLadder } from "./trend/sections/PrizeLadder.tsx";
import { Regions } from "./trend/sections/Regions.tsx";
import { resolveTemplate, type SectionId } from "./trend/sections/registry.ts";
import { TeamSize } from "./trend/sections/TeamSize.tsx";
import { TrendHero } from "./trend/TrendHero.tsx";
import type { TrendData } from "./trend/types.ts";
import { WinList } from "./trend/WinList.tsx";
import { WinsOverTime } from "./trend/WinsOverTime.tsx";

const TABS = ["open", "wins", "how"] as const;
type Tab = (typeof TABS)[number];
const isTab = (value: string | null): value is Tab =>
  TABS.includes(value as Tab);

async function loadTrend(
  trendId: string,
): Promise<{ data?: TrendData; error?: unknown }> {
  const [trend, posts, opportunities] = await Promise.all([
    client.GET("/trends/{trendId}", { params: { path: { trendId } } }),
    client.GET("/win-posts", { params: { query: { trendId, pageSize: 100 } } }),
    client.GET("/opportunities", {
      params: { query: { trendId, pageSize: 100 } },
    }),
  ]);
  if (trend.error || !trend.data) return { error: trend.error ?? true };
  return {
    data: {
      trend: trend.data,
      posts: posts.data?.items ?? [],
      opportunities: opportunities.data?.items ?? [],
    },
  };
}

function useTab(first: Tab): [Tab, (tab: Tab) => void] {
  const [tab, setTab] = useState<Tab>(first);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("tab");
    if (isTab(value)) setTab(value);
  }, []);
  const change = useCallback(
    (next: Tab) => {
      setTab(next);
      const url = new URL(window.location.href);
      if (next === first) url.searchParams.delete("tab");
      else url.searchParams.set("tab", next);
      window.history.replaceState(null, "", url);
    },
    [first],
  );
  return [tab, change];
}

function Insight({
  id,
  data,
  prizeTitle,
}: {
  id: SectionId;
  data: TrendData;
  prizeTitle: string;
}) {
  switch (id) {
    case "prizes":
      return <PrizeLadder data={data} title={prizeTitle} />;
    case "teams":
      return <TeamSize data={data} />;
    case "regions":
      return <Regions data={data} />;
  }
}

function NothingOpen({ data }: { data: TrendData }) {
  return (
    <EmptyState
      icon={<CompassIcon className="size-6" />}
      title="Nothing open right now"
      description="When an opportunity opens, it shows up here. A proven playbook can get you started meanwhile."
      action={
        <Button
          size="sm"
          variant="outline"
          nativeButton={false}
          render={
            <Link
              href={`/playbooks?q=${encodeURIComponent(data.trend.title)}`}
            />
          }
        >
          Find a playbook
        </Button>
      }
    />
  );
}

function Body({ data }: { data: TrendData }) {
  const template = resolveTemplate(data.trend);
  const { profile } = useFitProfile();
  // Lists first (Dribbble job boards): what is open, else the wins.
  const [tab, setTab] = useTab(data.opportunities.length > 0 ? "open" : "wins");
  const strip = template.sections.filter((id) => id !== "regions");
  return (
    <>
      <TrendHero data={data} />
      <FitReasons fit={evaluate(fromTrend(data.trend), profile)} />
      <Tabs
        value={tab}
        onValueChange={(value) => isTab(value) && setTab(value)}
        className="gap-6"
      >
        <div className="sticky top-0 z-30 -mx-4 border-b border-border bg-background px-4 @3xl:-mx-8 @3xl:px-8">
          <TabsList variant="line" className="h-11 gap-4">
            <TabsTrigger value="open">
              Open now{" "}
              <span className="text-xs text-muted-foreground tabular-nums">
                {data.opportunities.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="wins">
              Wins{" "}
              <span className="text-xs text-muted-foreground tabular-nums">
                {data.posts.length}
              </span>
            </TabsTrigger>
            <TabsTrigger value="how">How to win</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="open" className="motion-enter">
          {data.opportunities.length > 0 ? (
            <DeadlineTimeline
              data={data}
              title={template.deadlineTitle}
              limit={100}
            />
          ) : (
            <NothingOpen data={data} />
          )}
        </TabsContent>

        <TabsContent value="wins" className="motion-enter">
          <Panel
            icon={<TrophyIcon className="size-4" />}
            title="Every win"
            caption="newest first, each with its source"
          >
            <WinList data={data} />
          </Panel>
        </TabsContent>

        <TabsContent
          value="how"
          className="motion-enter grid grid-cols-1 gap-8 @3xl:grid-cols-main-aside"
        >
          <PatternSteps data={data} />
          <div className="flex flex-col gap-8">
            <WinsOverTime data={data} />
            {strip.map((id) => (
              <Insight
                key={id}
                id={id}
                data={data}
                prizeTitle={template.prizeTitle}
              />
            ))}
            {template.sections.includes("regions") ? (
              <Regions data={data} />
            ) : null}
            <FactsCard
              data={data}
              hideRegions={template.sections.includes("regions")}
            />
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}

export function TrendPage({ trendId }: { trendId: string }) {
  const [backHref, setBackHref] = useState("/trends");
  useEffect(() => setBackHref(lastExploreHref()), []);
  const result = useApi(
    () => loadTrend(trendId),
    [trendId],
    "We could not load this trend.",
  );
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 @3xl:px-8">
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1 text-xs text-muted-foreground"
      >
        <Link
          href={backHref as Route}
          className="hover:text-foreground focus-ring"
        >
          Explore
        </Link>
        {result.phase === "done" ? (
          <>
            <ChevronRightIcon className="size-3 shrink-0" aria-hidden />
            <span className="truncate">{result.data.trend.title}</span>
          </>
        ) : null}
      </nav>
      {result.phase === "loading" ? (
        <DetailSkeleton label="Loading trend" />
      ) : null}
      {result.phase === "error" && result.status === 404 ? (
        <EmptyState
          title="This trend is not here"
          description="It may have been merged into another trend."
          action={
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/trends" />}
            >
              Back to Explore
            </Button>
          }
        />
      ) : null}
      {result.phase === "error" && result.status !== 404 ? (
        <ErrorState message={result.message} onRetry={result.retry} />
      ) : null}
      {result.phase === "done" ? <Body data={result.data} /> : null}
    </div>
  );
}
