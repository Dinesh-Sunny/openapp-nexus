"use client";

// Goals of the current Space from the Goals API. Used by Studio home
// ("Continue", active goals only) and by the My goals page (all goals).
import { TargetIcon } from "lucide-react";
import Link from "next/link";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import { GoalCard } from "./GoalCard.tsx";

export function GoalsList({
  spaceId,
  activeOnly = false,
  title,
}: {
  spaceId: string;
  activeOnly?: boolean;
  title: string;
}) {
  const goals = useApi(
    () =>
      client.GET("/goals", {
        params: {
          query: {
            spaceId,
            ...(activeOnly ? { status: "running,paused,planned" } : {}),
          },
        },
      }),
    [spaceId, activeOnly],
    "We could not load your goals.",
  );
  const items = goals.phase === "done" ? (goals.data.items ?? []) : [];

  // On Studio home an empty "Continue" row is noise, so it hides itself.
  if (activeOnly && goals.phase === "done" && items.length === 0) return null;

  return (
    <section aria-labelledby={`goals-${title}`} className="flex flex-col gap-4">
      <h2 id={`goals-${title}`} className="text-base font-medium">
        {title}
      </h2>
      {goals.phase === "loading" ? (
        <ListSkeleton
          rows={2}
          label="Loading goals"
          className="@2xl:grid-cols-2"
          rowClassName="h-44 rounded-2xl"
        />
      ) : null}
      {goals.phase === "error" ? (
        <ErrorState message={goals.message} onRetry={goals.retry} />
      ) : null}
      {goals.phase === "done" && items.length === 0 ? (
        <EmptyState
          icon={<TargetIcon className="size-6" />}
          title="No goals yet"
          description="Pick a trending win or describe what you want to win, and we turn it into a goal with a plan."
          action={
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/studio" />}
            >
              Find something to win
            </Button>
          }
        />
      ) : null}
      {items.length > 0 ? (
        <div className="motion-stagger grid grid-cols-1 gap-3 @2xl:grid-cols-2">
          {items.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
