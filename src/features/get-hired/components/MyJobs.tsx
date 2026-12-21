"use client";

// My jobs: what you applied for, what you're hired for, and what's done.
import { BriefcaseIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { useMarket } from "../lib/use-market.ts";
import { SampleNote } from "./Bits.tsx";
import { JobList } from "./JobRow.tsx";

type Tab = "applied" | "active" | "done" | "posted";
const IN: Record<Tab, Schema<"Job">["status"][]> = {
  applied: ["applied"],
  active: ["accepted", "submitted"],
  done: ["approved", "paid", "declined", "released", "cancelled"],
  posted: [],
};

export function MyJobs() {
  const [tab, setTab] = useState<Tab>("active");
  const jobs = useMarket(
    () => client.GET("/jobs"),
    [],
    "We could not load your jobs.",
  );
  const all = jobs.phase === "done" ? (jobs.data.items ?? []) : [];
  const inTab = (t: Tab, j: Schema<"Job">) =>
    t === "posted" ? Boolean(j.mine) : !j.mine && IN[t].includes(j.status);
  const count = (t: Tab) => all.filter((j) => inTab(t, j)).length;
  const shown = all.filter((j) => inTab(tab, j));
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      <PageHeader
        title="My jobs"
        description="Jobs you applied for, are doing, and have finished."
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="h-11"
              nativeButton={false}
              render={<Link href="/get-hired/post" />}
            >
              Post a job
            </Button>
            <Button
              className="h-11"
              nativeButton={false}
              render={<Link href="/get-hired/jobs" />}
            >
              Find jobs
            </Button>
          </div>
        }
      />
      <SampleNote />
      <SegmentedControl<Tab>
        variant="underline"
        kind="tabs"
        size="lg"
        value={tab}
        onChange={setTab}
        options={[
          { value: "active", label: "Hired", count: count("active") },
          { value: "applied", label: "Applied", count: count("applied") },
          { value: "done", label: "Done", count: count("done") },
          { value: "posted", label: "Posted by you", count: count("posted") },
        ]}
      />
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
            title={
              tab === "applied"
                ? "No applications waiting"
                : tab === "active"
                  ? "Nothing you're hired for yet"
                  : "Nothing finished yet"
            }
            action={
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href="/get-hired/jobs" />}
              >
                Find jobs
              </Button>
            }
          />
        )
      ) : null}
    </div>
  );
}
