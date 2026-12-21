"use client";

// The way into Pick from a Trend: one call to action per opportunity kind the
// Trend has (a list to pick from, a comparison, or start it for your Space).
import { ArrowRightIcon, CompassIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import {
  OPPORTUNITY_KINDS,
  type OpportunityKind,
  pickHref,
} from "../lib/kinds.ts";

function byKind(items: readonly Schema<"Opportunity">[]) {
  const groups = new Map<OpportunityKind, Schema<"Opportunity">[]>();
  for (const item of items) {
    groups.set(item.kind, [...(groups.get(item.kind) ?? []), item]);
  }
  return [...groups.entries()];
}

export function TrendOpportunities({
  trendId,
  trendTitle,
}: {
  trendId: string;
  trendTitle: string;
}) {
  const opportunities = useApi(
    () => client.GET("/opportunities", { params: { query: { trendId } } }),
    [trendId],
    "We could not load what you can go for.",
  );

  return (
    <section aria-labelledby="go-for-it" className="flex flex-col gap-3">
      <h2 id="go-for-it" className="sr-only">
        Go for it
      </h2>
      {opportunities.phase === "loading" ? (
        <ListSkeleton rows={1} label="Loading opportunities" />
      ) : null}
      {opportunities.phase === "error" ? (
        <ErrorState
          message={opportunities.message}
          onRetry={opportunities.retry}
        />
      ) : null}
      {opportunities.phase === "done" ? (
        (opportunities.data.items ?? []).length === 0 ? (
          <EmptyState
            icon={<CompassIcon className="size-6" />}
            title="Nothing open for this trend yet"
            description="When an opportunity opens, such as a hackathon or a credits programme, it shows up here. Meanwhile, a proven playbook can get you started."
            action={
              <Button
                size="sm"
                variant="outline"
                nativeButton={false}
                render={
                  <Link
                    href={`/playbooks?q=${encodeURIComponent(trendTitle)}`}
                  />
                }
              >
                Find a playbook for this
              </Button>
            }
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            {byKind(opportunities.data.items ?? []).map(([kind, items]) => (
              <Button
                key={kind}
                className="rounded-full"
                nativeButton={false}
                render={<Link href={pickHref(kind, trendId, items) as Route} />}
              >
                {OPPORTUNITY_KINDS[kind].cta(items.length)}
                <ArrowRightIcon aria-hidden />
              </Button>
            ))}
          </div>
        )
      ) : null}
    </section>
  );
}
