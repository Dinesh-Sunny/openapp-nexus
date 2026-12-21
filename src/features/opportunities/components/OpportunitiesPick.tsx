"use client";

import { ArrowLeftIcon, CompassIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { StageBar } from "@/components/shell/StageBar";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
// Pick (Win · stage 2): the opportunities behind a Trend, laid out by kind:
// a list to choose one, or a comparison to choose several.
import {
  compareFit,
  evaluate,
  fromOpportunity,
  hasProfile,
  useFitProfile,
} from "@/features/fit/client";
import {
  DIFFICULTY_LABEL,
  EFFORT_LABEL,
  FORMAT_LABEL,
} from "@/features/trends/client";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import { OPPORTUNITY_KINDS, type OpportunityKind } from "../lib/kinds.ts";
import {
  matchesOpp,
  OPP_SORT_LABEL,
  type OppFilters,
  type OppSort,
  present,
  sortOpportunities,
} from "../lib/sort.ts";
import { CompareTable } from "./CompareTable.tsx";
import { OpportunityTable } from "./OpportunityTable.tsx";

const TITLES = {
  list: "Pick one to go for",
  compare: "Pick the ones to go for",
  setup: "Pick one to go for",
} as const;

function isKind(value: string | null): value is OpportunityKind {
  return value !== null && value in OPPORTUNITY_KINDS;
}

export function OpportunitiesPick() {
  const params = useSearchParams();
  const trendId = params.get("trendId") ?? undefined;
  const kindParam = params.get("kind");
  const kind = isKind(kindParam) ? kindParam : "listing";
  const layout = OPPORTUNITY_KINDS[kind].pick;
  const opportunities = useApi(
    () =>
      client.GET("/opportunities", { params: { query: { trendId, kind } } }),
    [trendId, kind],
    "We could not load the opportunities.",
  );
  const all =
    opportunities.phase === "done" ? (opportunities.data.items ?? []) : [];
  const [chosenSort, setSort] = useState<OppSort | null>(null);
  const { profile } = useFitProfile();
  const personal = hasProfile(profile);
  const fits = new Map(
    all.map((o) => [o.id, evaluate(fromOpportunity(o), profile)]),
  );
  const hasFit = personal || all.some((item) => item.fitPercent > 0);
  // With your fit (or scored fit) the best for you comes first; otherwise
  // the soonest deadline is the most useful order.
  const sort: OppSort = chosenSort ?? (hasFit ? "fit" : "deadline");
  const [filters, setFilters] = useState<OppFilters>({});
  const filtered = all.filter((item) => matchesOpp(item, filters));
  const items =
    sort === "fit" && personal
      ? sortOpportunities(filtered, "deadline").sort((a, b) => {
          const fa = fits.get(a.id);
          const fb = fits.get(b.id);
          return fa && fb ? compareFit(fa, fb) : 0;
        })
      : sortOpportunities(filtered, sort);
  const dimensions = [
    {
      key: "effort",
      label: "Effort",
      values: present(all, "effort", ["low", "medium", "high"]),
      names: EFFORT_LABEL,
    },
    {
      key: "difficulty",
      label: "Skill",
      values: present(all, "difficulty", [
        "beginner",
        "intermediate",
        "advanced",
      ]),
      names: DIFFICULTY_LABEL,
    },
    {
      key: "format",
      label: "Where",
      values: present(all, "format", ["online", "in_person", "hybrid"]),
      names: FORMAT_LABEL,
    },
  ] as const;

  return (
    <div className="motion-stagger mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10 @3xl:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href={trendId ? `/trends/${trendId}` : "/trends"} />}
        >
          <ArrowLeftIcon aria-hidden />
          {trendId ? "Back to the trend" : "Explore"}
        </Button>
        <StageBar mode="win" current={1} />
      </div>
      <PageHeader
        title={TITLES[layout]}
        actions={
          all.length > 1 ? (
            <div className="flex items-center gap-2">
              <label
                htmlFor="pick-sort"
                className="text-ui text-muted-foreground"
              >
                Sort
              </label>
              <NativeSelect
                id="pick-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as OppSort)}
              >
                {(Object.keys(OPP_SORT_LABEL) as OppSort[])
                  .filter((key) => key !== "fit" || hasFit)
                  .map((key) => (
                    <NativeSelectOption key={key} value={key}>
                      {OPP_SORT_LABEL[key]}
                    </NativeSelectOption>
                  ))}
              </NativeSelect>
            </div>
          ) : undefined
        }
      />
      {dimensions.some((d) => d.values.length > 1) ? (
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {dimensions
            .filter((d) => d.values.length > 1)
            .map((d) => (
              <fieldset
                key={d.key}
                className="flex flex-wrap items-center gap-1.5"
              >
                <legend className="sr-only">{d.label}</legend>
                <span className="text-ui text-muted-foreground">{d.label}</span>
                {d.values.map((value) => {
                  const on = filters[d.key] === value;
                  return (
                    <Button
                      key={value}
                      size="sm"
                      variant={on ? "default" : "outline"}
                      aria-pressed={on}
                      className="rounded-full"
                      onClick={() =>
                        setFilters((current) => ({
                          ...current,
                          [d.key]: on ? undefined : value,
                        }))
                      }
                    >
                      {(d.names as Record<string, string>)[value]}
                    </Button>
                  );
                })}
              </fieldset>
            ))}
        </div>
      ) : null}
      {opportunities.phase === "loading" ? (
        <ListSkeleton
          rows={4}
          label="Loading opportunities"
          rowClassName="h-28 rounded-2xl"
        />
      ) : null}
      {opportunities.phase === "error" ? (
        <ErrorState
          message={opportunities.message}
          onRetry={opportunities.retry}
        />
      ) : null}
      {opportunities.phase === "done" &&
      all.length > 0 &&
      items.length === 0 ? (
        <EmptyState
          title="Nothing matches these filters"
          action={
            <Button size="sm" variant="outline" onClick={() => setFilters({})}>
              Clear filters
            </Button>
          }
        />
      ) : null}
      {opportunities.phase === "done" && all.length === 0 ? (
        <EmptyState
          icon={<CompassIcon className="size-6" />}
          title="Nothing open right now"
          description="New opportunities show up here as soon as they open."
        />
      ) : null}
      {items.length > 0 && layout === "compare" ? (
        <CompareTable opportunities={items} />
      ) : null}
      {items.length > 0 && layout !== "compare" ? (
        <OpportunityTable
          opportunities={items}
          fits={personal ? fits : undefined}
        />
      ) : null}
    </div>
  );
}
