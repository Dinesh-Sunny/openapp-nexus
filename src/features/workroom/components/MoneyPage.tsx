"use client";

// Money for one Goal, live: budget you approved, credits agents used, what is
// left, and each Task's plan vs real use. Flat: three numbers, one bar, one
// list. Nothing here can spend; it only shows.
import Link from "next/link";
import { ErrorState, ListSkeleton } from "@/components/states";
import { useGoalMoney } from "@/features/goal-plan/client";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import { EarningsCard } from "./EarningsCard.tsx";
import { useWorkroom } from "./WorkroomProvider.tsx";

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tracking-tight tabular-nums">
        {value}
      </span>
      {hint ? (
        <span className="text-xs text-muted-foreground">{hint}</span>
      ) : null}
    </div>
  );
}

const STATUS_WORD: Record<string, string> = {
  waiting_for_you: "waiting for your yes",
  approved: "approved",
  consumed: "approved",
  declined: "declined",
  expired: "expired",
};

export function MoneyPage({ goalId }: { goalId: string }) {
  const spaceId = useWorkroom((s) => s.goal?.spaceId);
  const oppId = useWorkroom((s) => s.goal?.opportunityId);
  const money = useGoalMoney(goalId, spaceId);
  const opp = useApi(
    () =>
      oppId
        ? client.GET("/opportunities/{opportunityId}", {
            params: { path: { opportunityId: oppId } },
          })
        : Promise.resolve({ data: undefined }),
    [oppId],
    "",
  );
  const stream = opp.phase === "done" ? opp.data?.stream : undefined;
  if (money.phase === "loading")
    return <ListSkeleton rows={3} label="Loading money" />;
  if (money.phase === "error")
    return <ErrorState message="We could not load this Goal's money." />;

  const cap = money.approved ?? money.planned;
  const left = Math.max(0, cap - money.used);
  const share = cap > 0 ? Math.min(1, money.used / cap) : 0;
  const status = money.approvalStatus
    ? (STATUS_WORD[money.approvalStatus] ?? money.approvalStatus)
    : null;

  return (
    <div className="flex flex-col gap-6">
      {stream ? (
        <EarningsCard
          goalId={goalId}
          platform={stream.platform}
          creditsUsed={money.used}
        />
      ) : null}
      <section
        aria-label="Credits"
        className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5"
      >
        <div className="grid grid-cols-1 gap-5 @lg:grid-cols-3">
          <Stat
            label="Budget"
            value={`${cap} cr`}
            hint={
              money.approved !== null
                ? `Budget ${status ?? "set"}`
                : "Planned, not approved yet"
            }
          />
          <Stat
            label="Used"
            value={`${money.used} cr`}
            hint={`${money.runs} agent run${money.runs === 1 ? "" : "s"}`}
          />
          <Stat
            label="Left"
            value={`${left} cr`}
            hint="Agents stop and ask at 0"
          />
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Budget used"
          aria-valuemin={0}
          aria-valuemax={cap}
          aria-valuenow={money.used}
        >
          <div
            className={
              share >= 1 ? "h-full bg-destructive" : "h-full bg-primary"
            }
            style={{ width: `${share * 100}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Credits only. Nothing is paid, sent or submitted without your yes.
        </p>
      </section>

      <section aria-labelledby="money-tasks" className="flex flex-col gap-2">
        <h2 id="money-tasks" className="text-sm font-medium">
          By Task
        </h2>
        <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
          {money.tasks.map((task) => {
            const used = money.usedByTask.get(task.id) ?? 0;
            const planned = task.estimatedCredits ?? 0;
            return (
              <li
                key={task.id}
                className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
              >
                <Link
                  href={`/goals/${goalId}/flow`}
                  className="min-w-0 truncate hover:text-primary focus-ring"
                >
                  {task.title}
                </Link>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  <span
                    className={
                      used > planned && planned > 0
                        ? "font-medium text-destructive"
                        : "font-medium text-foreground"
                    }
                  >
                    {used}
                  </span>{" "}
                  of {planned} cr
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
