"use client";

import {
  SearchIcon,
  SlidersHorizontalIcon,
  TrendingUpIcon,
  UserRoundIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useMemo, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
// Explore (Win · Discover): every Trend with groups (outcome families),
// categories and subcategories, quick picks (easy wins, fast results, free to
// start, beginner friendly), facet filters and sorting. All options and
// counts come from the data; filters live in the URL.
import {
  compareFit,
  evaluate,
  FIT_STATUS,
  type FitStatus,
  fromOpportunity,
  fromTrend,
  hasProfile,
  loadUniverse,
  useFitProfile,
} from "@/features/fit/client";
import { useApi } from "@/hooks/use-api";
import type { Schema } from "@/lib/api/index.ts";
import { useEventMarks } from "@/lib/event-marks";
import { cn } from "@/lib/utils";
import {
  COST_LABEL,
  type CostBucket,
  DIFFICULTY_LABEL,
  type Difficulty,
  EFFORT_LABEL,
  type Effort,
  type FilterKey,
  FORMAT_LABEL,
  facetOptions,
  matches,
  SORT_LABEL,
  type SortKey,
  sortTrends,
  TIME_LABEL,
  type TimeBucket,
  type WorkFormat,
} from "../lib/facets.ts";
import {
  OUTCOME_LOOKS,
  OUTCOME_ORDER,
  type OutcomeFamily,
} from "../lib/looks.ts";
import { isStream } from "../lib/streams.ts";
import { useExploreFilters } from "../lib/use-explore-filters.ts";
import { EventsTable } from "./EventsTable.tsx";
import { ExploreFiltersPanel, hasAnyFacet } from "./ExploreFilters.tsx";
import { type OpenSummary, TrendCard } from "./TrendCard.tsx";

const _STATUS_KEYS = Object.keys(FIT_STATUS) as FitStatus[];

const QUICK_PICKS = [
  { label: "Easy wins", key: "effort", value: "low" },
  { label: "Fast results", key: "time", value: "week" },
  { label: "Free to start", key: "cost", value: "free" },
  { label: "Beginner friendly", key: "difficulty", value: "beginner" },
] as const satisfies readonly {
  label: string;
  key: FilterKey;
  value: string;
}[];

function chipLabel(key: FilterKey, value: string): string {
  switch (key) {
    case "family":
      return OUTCOME_LOOKS[value as OutcomeFamily]?.label ?? value;
    case "effort":
      return EFFORT_LABEL[value as Effort] ?? value;
    case "difficulty":
      return DIFFICULTY_LABEL[value as Difficulty] ?? value;
    case "time":
      return TIME_LABEL[value as TimeBucket] ?? value;
    case "cost":
      return COST_LABEL[value as CostBucket] ?? value;
    case "format":
      return FORMAT_LABEL[value as WorkFormat] ?? value;
    case "q":
      return `"${value}"`;
    default:
      return value;
  }
}

const MODES = ["mine", "all", "interested", "hidden"] as const;
type Mode = (typeof MODES)[number];

function Results({
  trends,
  opportunities,
}: {
  trends: Schema<"Trend">[];
  opportunities: Schema<"Opportunity">[];
}) {
  const {
    filters,
    sort: sortParam,
    fit: fitFilter,
    shelf,
    update,
    clear,
  } = useExploreFilters();
  const { profile } = useFitProfile();
  const personal = hasProfile(profile);
  // With a fit profile, "Best for you" is the default order.
  const sort: SortKey = sortParam ?? (personal ? "fit" : "wins");
  const fits = useMemo(
    () => new Map(trends.map((t) => [t.id, evaluate(fromTrend(t), profile)])),
    [trends, profile],
  );
  const openByTrend = useMemo(() => {
    const now = Date.now();
    const out = new Map<string, OpenSummary>();
    for (const o of opportunities) {
      if (!o.trendId || (o.deadline && Date.parse(o.deadline) < now)) continue;
      const entry = out.get(o.trendId) ?? { total: 0, qualify: 0 };
      entry.total += 1;
      if (evaluate(fromOpportunity(o), profile).status === "qualify")
        entry.qualify += 1;
      out.set(o.trendId, entry);
    }
    return out;
  }, [opportunities, profile]);
  const setFilter = (key: FilterKey, value: string | undefined) =>
    update({ [key]: value });

  const matching = useMemo(
    () => trends.filter((t) => matches(t, filters)),
    [trends, filters],
  );
  const shown = useMemo(() => {
    const inFit = fitFilter
      ? matching.filter((t) => fits.get(t.id)?.status === fitFilter)
      : matching;
    const sorted = sortTrends(inFit, sort);
    if (sort !== "fit") return sorted;
    // Trends with open opportunities you qualify for come first (most of
    // those first), then the rest by their own fit.
    const ready = (t: Schema<"Trend">) => openByTrend.get(t.id)?.qualify ?? 0;
    return sorted.sort((a, b) => {
      const fa = fits.get(a.id);
      const fb = fits.get(b.id);
      return (
        Number(ready(b) > 0) - Number(ready(a) > 0) ||
        ready(b) - ready(a) ||
        (fa && fb ? compareFit(fa, fb) : 0) ||
        b.winCount - a.winCount
      );
    });
  }, [matching, fits, fitFilter, sort, openByTrend]);
  // Everything below counts open events (closing later, or rolling) from one
  // list, so every number matches the rows it leads to. Nothing is stored.
  const trendById = useMemo(
    () => new Map(trends.map((t) => [t.id, t])),
    [trends],
  );
  const allOpen = useMemo(() => {
    const now = Date.now();
    return opportunities.filter(
      (o) => !o.deadline || Date.parse(o.deadline) >= now,
    );
  }, [opportunities]);
  const shelfCounts = useMemo(() => {
    let streams = 0;
    for (const o of allOpen) if (isStream(o)) streams += 1;
    return {
      competitions: allOpen.length - streams,
      streams,
      all: allOpen.length,
    };
  }, [allOpen]);
  const openEvents = useMemo(
    () =>
      shelf === "all"
        ? allOpen
        : allOpen.filter((o) => isStream(o) === (shelf === "streams")),
    [allOpen, shelf],
  );
  const eventFits = useMemo(
    () =>
      new Map(
        openEvents.map((o) => [o.id, evaluate(fromOpportunity(o), profile)]),
      ),
    [openEvents, profile],
  );
  // Each event seen through the filter fields: its own family, category,
  // tags, effort, difficulty and format; typical time and cost from its trend.
  const views = useMemo(
    () =>
      openEvents.map((o) => {
        const t = o.trendId ? trendById.get(o.trendId) : undefined;
        const view = {
          title: o.title,
          outcomeFamily: o.outcomeFamily,
          category: o.category ?? t?.category,
          subcategory: o.subcategory ?? t?.subcategory,
          tags: o.tags?.length ? o.tags : (t?.tags ?? []),
          effort: o.effort ?? t?.effort,
          difficulty: o.difficulty ?? t?.difficulty,
          typicalDays: t?.typicalDays,
          typicalCost: t?.typicalCost,
          formats: o.format ? [o.format] : (t?.formats ?? []),
          audiences: t?.audiences ?? [],
        } as unknown as Schema<"Trend">;
        return { o, view };
      }),
    [openEvents, trendById],
  );
  // Which events: you qualify (default with a profile), all, interested, hidden.
  const marks = useEventMarks();
  const [show, setShow] = useState<Mode>("mine");
  const [view, setView] = useState<"events" | "trends">("events");
  const inMode = (mode: Mode, o: Schema<"Opportunity">) =>
    mode === "hidden"
      ? marks[o.id] === "hidden"
      : marks[o.id] !== "hidden" &&
        (mode === "all" ||
          (mode === "mine"
            ? eventFits.get(o.id)?.status === "qualify"
            : marks[o.id] === "interested"));
  const passFit = (o: Schema<"Opportunity">) =>
    !fitFilter || eventFits.get(o.id)?.status === fitFilter;
  const counts = Object.fromEntries(
    MODES.map((mode) => [
      mode,
      views.filter(
        (x) => inMode(mode, x.o) && passFit(x.o) && matches(x.view, filters),
      ).length,
    ]),
  ) as Record<Mode, number>;
  const exists = (mode: Mode) => views.some((x) => inMode(mode, x.o));
  // Fall back when a tab has gone (nothing hidden or saved, or no profile).
  // Nothing you qualify for yet (often true for streams, which need your
  // account numbers): start on everything open instead of an empty list.
  const fallbackAll = show === "mine" && counts.mine === 0 && counts.all > 0;
  const current: Mode = fallbackAll
    ? "all"
    : (show === "hidden" || show === "interested") && !exists(show)
      ? personal
        ? "mine"
        : "all"
      : personal || show !== "mine"
        ? show
        : "all";
  const pool = views.filter((x) => inMode(current, x.o) && passFit(x.o));
  const facets = facetOptions(
    pool.map((x) => x.view),
    filters,
  );
  const rows = useMemo(() => {
    const order = new Map(sortTrends(trends, sort).map((t, i) => [t.id, i]));
    const rank = (o: Schema<"Opportunity">) =>
      o.trendId ? (order.get(o.trendId) ?? 1e6) : 1e6;
    const due = (o: Schema<"Opportunity">) =>
      o.deadline ? Date.parse(o.deadline) : Number.POSITIVE_INFINITY;
    return pool
      .filter((x) => matches(x.view, filters))
      .map((x) => x.o)
      .sort((a, b) => {
        if (sort === "fit") {
          const fa = eventFits.get(a.id);
          const fb = eventFits.get(b.id);
          const byFit = fa && fb ? compareFit(fa, fb) : 0;
          if (byFit) return byFit;
        } else {
          const byTrend = rank(a) - rank(b);
          if (byTrend) return byTrend;
        }
        return due(a) - due(b);
      });
  }, [pool, filters, trends, sort, eventFits]);
  const qualifyCount = counts.mine;
  // Group pills count what you would see in the current tab for each group.
  const familyPool = pool.filter((x) =>
    matches(x.view, {
      ...filters,
      family: undefined,
      category: undefined,
      subcategory: undefined,
    }),
  );
  const familyCounts = new Map<OutcomeFamily, number>();
  for (const x of familyPool)
    familyCounts.set(
      x.view.outcomeFamily,
      (familyCounts.get(x.view.outcomeFamily) ?? 0) + 1,
    );
  // Every group is always listed: one with nothing in this tab shows how many
  // are open overall, and picking it switches to All open.
  const openFamilyCounts = new Map<OutcomeFamily, number>();
  for (const x of views)
    if (
      inMode("all", x.o) &&
      passFit(x.o) &&
      matches(x.view, {
        ...filters,
        family: undefined,
        category: undefined,
        subcategory: undefined,
      })
    )
      openFamilyCounts.set(
        x.view.outcomeFamily,
        (openFamilyCounts.get(x.view.outcomeFamily) ?? 0) + 1,
      );
  const quickPicks = QUICK_PICKS.filter((pick) =>
    pool.some((x) => matches(x.view, { ...filters, [pick.key]: pick.value })),
  );
  const active = (Object.entries(filters) as [FilterKey, string][]).filter(
    ([, v]) => v,
  );
  const showPanel = hasAnyFacet(facets);
  // On narrow screens the filters fold behind a button so results come first.
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filterCount = active.filter(
    ([k]) => k !== "family" && k !== "q",
  ).length;

  return (
    <>
      <ExploreHeader
        summary={
          <>
            <b className="font-medium text-foreground tabular-nums">
              {counts.all.toLocaleString("en-GB")}
            </b>{" "}
            open
            {personal ? (
              <>
                {" · "}
                <b className="font-medium text-primary tabular-nums">
                  {qualifyCount.toLocaleString("en-GB")}
                </b>{" "}
                you qualify for
              </>
            ) : null}
            {" · "}
            <b className="font-medium text-foreground tabular-nums">
              {matching.length}
            </b>{" "}
            {matching.length === 1 ? "trend" : "trends"}
          </>
        }
        personal={personal}
      />
      <SegmentedControl<"competitions" | "streams" | "all">
        variant="underline"
        kind="tabs"
        size="lg"
        value={shelf}
        onChange={(next) => {
          if (next === "streams") setView("events");
          update({ shelf: next === "competitions" ? undefined : next });
        }}
        options={[
          {
            value: "competitions",
            label: "Competitions",
            count: shelfCounts.competitions.toLocaleString("en-GB"),
          },
          {
            value: "streams",
            label: "Earning streams",
            count: shelfCounts.streams.toLocaleString("en-GB"),
          },
          {
            value: "all",
            label: "All",
            count: shelfCounts.all.toLocaleString("en-GB"),
          },
        ]}
      />
      {/* one sticky bar: groups, the top quick picks, sort and all filters */}
      <div className="sticky top-0 z-30 -mx-4 flex flex-col gap-2 border-b border-border bg-background/95 px-4 py-3 backdrop-blur @3xl:-mx-8 @3xl:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <nav
            aria-label="Groups"
            className="flex min-w-0 grow basis-full flex-wrap gap-1 @3xl:basis-0"
          >
            <button
              type="button"
              aria-pressed={!filters.family}
              onClick={() => update({ family: undefined })}
              className={cn(
                "motion-colors focus-ring inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm",
                !filters.family
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              All
              <span className="tabular-nums opacity-70">
                {familyPool.length}
              </span>
            </button>
            {OUTCOME_ORDER.filter((family) => openFamilyCounts.get(family)).map(
              (family) => {
                const Icon = OUTCOME_LOOKS[family].icon;
                const on = filters.family === family;
                const here = familyCounts.get(family) ?? 0;
                return (
                  <button
                    key={family}
                    type="button"
                    aria-pressed={on}
                    title={
                      here
                        ? undefined
                        : `${openFamilyCounts.get(family)} open - shows All open`
                    }
                    onClick={() => {
                      if (!here && !on) setShow("all");
                      update({ family: on ? undefined : family });
                    }}
                    className={cn(
                      "motion-colors focus-ring inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm",
                      on
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      !here && !on && "opacity-60",
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden />
                    {OUTCOME_LOOKS[family].label}
                    <span className="tabular-nums opacity-70">
                      {here || openFamilyCounts.get(family)}
                    </span>
                  </button>
                );
              },
            )}
          </nav>
          <label htmlFor="explore-sort" className="sr-only">
            Sort
          </label>
          <NativeSelect
            id="explore-sort"
            value={sort}
            onChange={(event) =>
              update({
                sort:
                  event.target.value === (personal ? "fit" : "wins")
                    ? undefined
                    : event.target.value,
              })
            }
          >
            {(Object.keys(SORT_LABEL) as SortKey[]).map((key) => (
              <NativeSelectOption key={key} value={key}>
                {SORT_LABEL[key]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {showPanel ? (
            <Button
              variant="outline"
              className="min-h-9"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontalIcon aria-hidden />
              Filters
              {filterCount ? (
                <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground tabular-nums">
                  {filterCount}
                </span>
              ) : null}
            </Button>
          ) : null}
        </div>
        {quickPicks.length || active.length ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {/* three quick picks at most (Hick's law), then what is on */}
            {quickPicks.slice(0, 3).map((pick) => {
              const on = filters[pick.key] === pick.value;
              return (
                <button
                  key={pick.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setFilter(pick.key, on ? undefined : pick.value)
                  }
                  className={cn(
                    "motion-colors focus-ring inline-flex min-h-8 items-center rounded-full border px-3 text-xs",
                    on
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {pick.label}
                </button>
              );
            })}
            {active
              .filter(
                ([key, value]) =>
                  key !== "family" &&
                  !quickPicks.some((p) => p.key === key && p.value === value),
              )
              .map(([key, value]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key, undefined)}
                  className="motion-colors focus-ring inline-flex min-h-8 items-center gap-1 rounded-full bg-secondary px-3 text-xs text-secondary-foreground"
                >
                  {chipLabel(key, value)}
                  <XIcon className="size-3" aria-hidden />
                  <span className="sr-only">Remove filter</span>
                </button>
              ))}
            {active.length ? (
              <button
                type="button"
                onClick={clear}
                className="focus-ring min-h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
              >
                Clear all
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* one list at a time: events (default) or the trends behind them */}
      <section aria-label="Results" className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* biome-ignore lint/a11y/useSemanticElements: a segmented control, not a form section */}
          <div
            role="group"
            aria-label="Which events"
            className="inline-flex flex-wrap rounded-full bg-muted p-0.5"
          >
            {(
              [
                ["mine", "You qualify", personal],
                ["all", "All open", true],
                ["interested", "Interested", exists("interested")],
                ["hidden", "Hidden", exists("hidden")],
              ] as const
            )
              .filter(([, , on]) => on)
              .map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={current === key}
                  onClick={() => {
                    setShow(key);
                    setView("events");
                  }}
                  className={cn(
                    "motion-colors focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm",
                    current === key && view === "events"
                      ? "bg-background font-medium shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {counts[key].toLocaleString("en-GB")}
                  </span>
                </button>
              ))}
          </div>
          {shelf === "streams" ? null : (
            /* biome-ignore lint/a11y/useSemanticElements: a segmented control, not a form section */
            <div
              role="group"
              aria-label="View"
              className="inline-flex rounded-full bg-muted p-0.5"
            >
              {(["events", "trends"] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={view === key}
                  onClick={() => setView(key)}
                  className={cn(
                    "motion-colors focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm",
                    view === key
                      ? "bg-background font-medium shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {key === "events" ? "Events" : "Trends"}
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {key === "events" ? rows.length : shown.length}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        {view === "trends" ? (
          shown.length === 0 ? (
            <EmptyState title="No trends match these filters" />
          ) : (
            <div className="motion-stagger grid grid-cols-1 gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3">
              {shown.map((trend) => (
                <TrendCard
                  key={trend.id}
                  trend={trend}
                  fit={personal ? fits.get(trend.id) : undefined}
                  open={openByTrend.get(trend.id)}
                />
              ))}
            </div>
          )
        ) : rows.length === 0 ? (
          <EmptyState
            title={
              current === "mine"
                ? "Nothing open you qualify for with these filters"
                : current === "interested"
                  ? "Tap the thumbs up on an event to save it here"
                  : shelf === "streams"
                    ? "No earning streams match yet"
                    : "No open events match these filters"
            }
            action={
              current === "mine" ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShow("all")}
                >
                  Show all open
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={clear}>
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <EventsTable
            events={rows}
            trends={trendById}
            fits={eventFits}
            personal={personal}
            streams={shelf === "streams"}
          />
        )}
      </section>

      {showPanel ? (
        <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
          <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-sm">
            <SheetHeader className="border-b border-border">
              <SheetTitle>Filters</SheetTitle>
              <SheetDescription>
                {rows.length} {rows.length === 1 ? "match" : "matches"}
              </SheetDescription>
            </SheetHeader>
            <div className="p-4">
              <ExploreFiltersPanel
                facets={facets}
                filters={filters}
                onChange={setFilter}
              />
            </div>
            <div className="mt-auto flex gap-2 border-t border-border p-4">
              <Button
                className="min-h-11 flex-1"
                onClick={() => setFiltersOpen(false)}
              >
                Show {rows.length}
              </Button>
              <Button variant="ghost" className="min-h-11" onClick={clear}>
                Clear all
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </>
  );
}

export function ExplorePage() {
  const trends = useApi(loadUniverse, [], "We could not load trends.");
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6 @3xl:px-8">
      {trends.phase !== "done" ? <ExploreHeader /> : null}
      {trends.phase === "loading" ? (
        <div className="flex flex-col gap-4">
          {/* the shelf tabs, filter bar and event table that load in */}
          <Skeleton className="h-10 w-80 max-w-full rounded-full" />
          <Skeleton className="h-11 w-full rounded-xl" />
          <TableSkeleton rows={8} label="Loading trends" rowClassName="h-16" />
        </div>
      ) : null}
      {trends.phase === "error" ? (
        <ErrorState message={trends.message} onRetry={trends.retry} />
      ) : null}
      {trends.phase === "done" && trends.data.trends.length === 0 ? (
        <EmptyState
          icon={<TrendingUpIcon className="size-6" />}
          title="No trends yet"
          description="When people post their wins, we merge them here so you can see what is working right now."
        />
      ) : null}
      {trends.phase === "done" && trends.data.trends.length > 0 ? (
        <Results
          trends={trends.data.trends}
          opportunities={trends.data.opportunities}
        />
      ) : null}
    </div>
  );
}

/** Explore's header: title and live counts left; search and your fit right. */
function ExploreHeader({
  summary,
  personal,
}: {
  summary?: ReactNode;
  personal?: boolean;
}) {
  return (
    <PageHeader
      title="Explore"
      description={
        summary ??
        "What people are winning right now, and what is open for you."
      }
      actions={
        <div className="flex w-full items-center gap-2 @3xl:w-auto">
          <ExploreSearch />
          <Button
            variant="outline"
            className="h-11 shrink-0 rounded-full"
            nativeButton={false}
            render={<Link href="/fit" />}
          >
            <UserRoundIcon aria-hidden />
            {personal ? "Profile" : "Set up profile"}
          </Button>
        </div>
      }
    />
  );
}

/** The page's main action: find a way to win (search lives in the URL). */
function ExploreSearch() {
  const { filters, update } = useExploreFilters();
  return (
    <div className="relative min-w-0 flex-1 @3xl:w-96 @3xl:flex-none">
      <SearchIcon
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <label htmlFor="explore-search" className="sr-only">
        Search wins
      </label>
      <Input
        id="explore-search"
        type="search"
        placeholder="Search wins, categories or tags"
        defaultValue={filters.q ?? ""}
        onChange={(event) =>
          update({ q: event.target.value.trim() || undefined })
        }
        className="h-11 rounded-full pl-10"
      />
    </div>
  );
}
