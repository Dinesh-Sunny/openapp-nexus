"use client";

// Goal activity (after affectUI's Agent / Activity): everything you and your
// agents did on this Goal as one feed - each step a sentence, who did it,
// grouped by day - with a detail panel and Undo while it can still be undone.
import { ArrowRightIcon, BotIcon, RotateCcwIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ModelBadge } from "@/components/ModelBadge";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  agentName,
  formatMs,
  type Run,
  runDuration,
  tokenTotals,
} from "../lib/runs.ts";
import { runTitle, StatusBadge, useRuns } from "./AgentRunsPages.tsx";
import { useWorkroom } from "./WorkroomProvider.tsx";

type Item = {
  key: string;
  at: string;
  who: "you" | "agent";
  agent?: string;
  text: string;
  undoAt?: string;
  run?: Run;
};

type Filter = "all" | "agents" | "you" | "undo";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "agents", label: "Agents" },
  { id: "you", label: "You" },
  { id: "undo", label: "Can undo" },
];

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date();
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

function Who({ item }: { item: Item }) {
  return item.who === "you" ? (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
      <UserIcon className="size-4" aria-hidden />
    </span>
  ) : (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
      <BotIcon className="size-4" aria-hidden />
    </span>
  );
}

export function ActivityFeed({ goalId }: { goalId: string }) {
  const edits = useWorkroom((s) => s.activity);
  const undo = useWorkroom((s) => s.undo);
  const { runs } = useRuns(goalId);
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);

  const items: Item[] = [
    ...edits.map((e) => ({
      key: `e-${e.at}`,
      at: e.at,
      who: e.who,
      // Workroom edits not made by you come from the main agent.
      agent: "Main agent",
      text: e.label,
      undoAt: e.undo ? e.at : undefined,
    })),
    ...(runs ?? []).map((r) => ({
      key: `r-${r.id}`,
      at: r.startedAt,
      who: "agent" as const,
      agent: agentName(r.agentId),
      text: runTitle(r),
      run: r,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const pass = (i: Item, f: Filter) =>
    f === "all" ||
    (f === "agents" && i.who === "agent") ||
    (f === "you" && i.who === "you") ||
    (f === "undo" && !!i.undoAt);
  const shown = items.filter((i) => pass(i, filter));
  const days = new Map<string, Item[]>();
  for (const i of shown) {
    const d = dayLabel(i.at);
    days.set(d, [...(days.get(d) ?? []), i]);
  }
  const current = items.find((i) => i.key === open) ?? null;

  if (items.length === 0)
    return (
      <EmptyState
        title="Nothing has happened yet"
        description="Everything you and your agents do on this Goal shows here, newest first, with Undo while a change can still be taken back."
      />
    );

  return (
    <div className="activity-layout grid gap-4">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="flex flex-wrap gap-1">
          {FILTERS.map((f) => {
            const n = items.filter((i) => pass(i, f.id)).length;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "motion-colors focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm",
                  filter === f.id
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {f.label}
                <span className="tabular-nums opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
        {shown.length === 0 ? (
          <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
            Nothing here for this filter.
          </p>
        ) : (
          [...days].map(([day, list]) => (
            <section key={day} className="flex flex-col gap-1">
              <h3 className="flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium">
                {day}
                <span className="rounded-full bg-background px-1.5 tabular-nums">
                  {list.length}
                </span>
              </h3>
              <ul className="flex flex-col">
                {list.map((i) => (
                  <li key={i.key}>
                    <div
                      className={cn(
                        "activity-row flex items-center gap-3 rounded-xl px-3 py-2.5",
                        open === i.key && "bg-muted",
                      )}
                    >
                      <span className="w-11 shrink-0 text-xs tabular-nums text-muted-foreground">
                        {clock(i.at)}
                      </span>
                      <Who item={i} />
                      <button
                        type="button"
                        onClick={() => setOpen(open === i.key ? null : i.key)}
                        className="focus-ring flex min-w-0 flex-1 flex-col rounded-md text-left"
                      >
                        <span className="truncate text-sm font-medium">
                          {i.text}
                        </span>
                        <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              i.who === "you" ? "bg-highlight" : "bg-primary",
                            )}
                          />
                          {i.who === "you"
                            ? "You changed this"
                            : `${i.agent} · on its own`}
                        </span>
                      </button>
                      {i.undoAt ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          onClick={() => i.undoAt && undo(i.undoAt)}
                        >
                          <RotateCcwIcon aria-hidden />
                          Undo
                        </Button>
                      ) : i.run ? (
                        <StatusBadge status={i.run.status} />
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Final
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      <aside className="hidden @4xl:block">
        {current ? (
          <div className="sticky top-4 flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-start gap-3">
              <Who item={current} />
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-semibold">{current.text}</span>
                <span className="text-xs text-muted-foreground">
                  {current.who === "you" ? "You" : current.agent}
                </span>
              </div>
            </div>
            <dl className="activity-facts grid gap-x-3 gap-y-2 text-sm">
              <dt className="text-muted-foreground">When</dt>
              <dd>
                {dayLabel(current.at)} {clock(current.at)}
              </dd>
              {current.run ? (
                <>
                  <dt className="text-muted-foreground">Status</dt>
                  <dd>
                    <StatusBadge status={current.run.status} />
                  </dd>
                  <dt className="text-muted-foreground">Model</dt>
                  <dd>
                    {current.run.modelVersion ? (
                      <ModelBadge model={current.run.modelVersion} />
                    ) : (
                      "-"
                    )}
                  </dd>
                  <dt className="text-muted-foreground">Took</dt>
                  <dd className="tabular-nums">
                    {formatMs(runDuration(current.run))}
                  </dd>
                  <dt className="text-muted-foreground">Steps</dt>
                  <dd className="tabular-nums">
                    {current.run.steps?.length ?? 0}
                    {tokenTotals(current.run)
                      ? ` · ${(tokenTotals(current.run)?.input ?? 0) + (tokenTotals(current.run)?.output ?? 0)} tokens`
                      : ""}
                  </dd>
                </>
              ) : (
                <>
                  <dt className="text-muted-foreground">Undo</dt>
                  <dd>{current.undoAt ? "Still possible" : "Final"}</dd>
                </>
              )}
            </dl>
            {current.run ? (
              <Link
                href={`/goals/${goalId}/runs/${current.run.id}`}
                className="motion-colors focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-border text-sm font-medium hover:bg-muted"
              >
                Open the full trace
                <ArrowRightIcon className="size-4" aria-hidden />
              </Link>
            ) : current.undoAt ? (
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => current.undoAt && undo(current.undoAt)}
              >
                <RotateCcwIcon aria-hidden />
                Undo this change
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="sticky top-4 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            Pick a line to see who did it, when, on which model, and to undo it.
          </div>
        )}
      </aside>
    </div>
  );
}
