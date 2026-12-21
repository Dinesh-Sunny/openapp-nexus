"use client";

// Find jobs: every open job, searchable, with category chips that count.
import { BriefcaseIcon, SearchIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { client } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useMarket } from "../lib/use-market.ts";
import { SampleNote } from "./Bits.tsx";
import { JobList } from "./JobRow.tsx";

export function JobsList({ limit }: { limit?: number }) {
  const jobs = useMarket(
    () => client.GET("/jobs", { params: { query: { status: "open" } } }),
    [],
    "We could not load jobs.",
  );
  if (jobs.phase === "loading")
    return (
      <TableSkeleton
        header={false}
        rows={4}
        rowClassName="h-20"
        className="rounded-2xl"
        label="Loading jobs"
      />
    );
  if (jobs.phase === "error")
    return <ErrorState message={jobs.message} onRetry={jobs.reload} />;
  const items = (jobs.data.items ?? []).slice(0, limit);
  if (items.length === 0)
    return (
      <EmptyState
        icon={<BriefcaseIcon className="size-6" />}
        title="No open jobs yet"
        description="When businesses post jobs that fit you, they show up here."
      />
    );
  return <JobList jobs={items} />;
}

export function FindJobs() {
  const jobs = useMarket(
    () => client.GET("/jobs", { params: { query: { status: "open" } } }),
    [],
    "We could not load jobs.",
  );
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const all = jobs.phase === "done" ? (jobs.data.items ?? []) : [];
  const searched = useMemo(() => {
    const words = q.trim().toLowerCase();
    return all.filter(
      (j) =>
        !words ||
        `${j.title} ${j.brief} ${j.business?.name ?? ""} ${(j.skills ?? []).join(" ")}`
          .toLowerCase()
          .includes(words),
    );
  }, [all, q]);
  const categories = useMemo(() => {
    const m = new Map<string, number>();
    for (const j of searched)
      if (j.category) m.set(j.category, (m.get(j.category) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [searched]);
  const shown = category
    ? searched.filter((j) => j.category === category)
    : searched;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      <PageHeader
        title="Find jobs"
        count={all.length}
        description="Paid work from real businesses. You keep 100% of the price; the business pays our fee."
        actions={
          <Button
            variant="outline"
            className="h-11"
            nativeButton={false}
            render={<Link href="/get-hired/post" />}
          >
            Post a job
          </Button>
        }
      />
      <SampleNote />
      <div className="flex flex-col gap-3">
        <label className="relative" htmlFor="job-search">
          <span className="sr-only">Search jobs</span>
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="job-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by skill, business or title"
            className="h-11 pl-9"
          />
        </label>
        <div className="no-scrollbar flex gap-1 overflow-x-auto">
          {[["All", searched.length] as const, ...categories].map(
            ([name, n]) => {
              const on = name === "All" ? !category : category === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setCategory(name === "All" ? null : name)}
                  className={cn(
                    "focus-ring inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm motion-colors",
                    on
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {name}
                  <span className="tabular-nums opacity-70">{n}</span>
                </button>
              );
            },
          )}
        </div>
      </div>
      {jobs.phase === "loading" ? (
        <TableSkeleton
          header={false}
          rows={4}
          rowClassName="h-20"
          className="rounded-2xl"
          label="Loading jobs"
        />
      ) : null}
      {jobs.phase === "error" ? (
        <ErrorState message={jobs.message} onRetry={jobs.reload} />
      ) : null}
      {jobs.phase === "done" ? (
        shown.length ? (
          <JobList jobs={shown} />
        ) : (
          <EmptyState
            icon={<BriefcaseIcon className="size-6" />}
            title="No jobs match"
            description="Try another word or category."
          />
        )
      ) : null}
    </div>
  );
}
