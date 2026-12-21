"use client";

// The main agent's answer card: the events it found as compact rows (fit,
// prize, closing date, source) and up to four buttons. A button is the owner's
// yes: nothing changes until it is tapped, and each says what it did.
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import {
  ArrowUpRightIcon,
  HourglassIcon,
  PlayIcon,
  PlugIcon,
  SparklesIcon,
  UserRoundPenIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SourceLink } from "@/components/page/SourceLink";
import { Button } from "@/components/ui/button";
import { applyFitText, FitPill } from "@/features/fit/client";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { formatMoney } from "../../../lib/money.ts";
import type { AssistantCardArgs, AssistantCardResult } from "../lib/adapter.ts";

type Action = Schema<"AssistantAction">;

const ICON = {
  open_page: ArrowUpRightIcon,
  start_goal: SparklesIcon,
  update_fit: UserRoundPenIcon,
  run_task: PlayIcon,
  connect: PlugIcon,
} as const;

function days(deadline: string | undefined): string | null {
  if (!deadline) return null;
  const left = Math.ceil((Date.parse(deadline) - Date.now()) / 86_400_000);
  return left <= 0 ? "today" : `${left}d`;
}

function ActionButton({ action }: { action: Action }) {
  const router = useRouter();
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "busy" }
    | { kind: "done" | "error"; text: string }
  >({ kind: "idle" });
  const Icon = ICON[action.kind];
  const go = async () => {
    if (action.kind === "open_page" || action.kind === "start_goal") {
      if (action.href) router.push(action.href as Route);
      return;
    }
    if (action.kind === "connect") {
      router.push("/connections");
      return;
    }
    setState({ kind: "busy" });
    if (action.kind === "update_fit" && action.fitText) {
      const r = await applyFitText(action.fitText);
      setState(
        r.ok
          ? { kind: "done", text: `Saved: ${r.changes.join(", ")}` }
          : { kind: "error", text: r.error },
      );
      return;
    }
    if (action.kind === "run_task" && action.taskId) {
      const { data, error } = await client.POST("/tasks/{taskId}/run", {
        params: {
          path: { taskId: action.taskId },
          header: { "Idempotency-Key": crypto.randomUUID() },
        },
      });
      setState(
        error || !data
          ? {
              kind: "error",
              text:
                (error as { detail?: string } | undefined)?.detail ??
                "That Task couldn't start.",
            }
          : {
              kind: "done",
              text:
                data.status === "failed"
                  ? "It ran but didn't finish. Open the Task to try again."
                  : "Done. Open the to-do list to see what it delivered.",
            },
      );
      return;
    }
    setState({ kind: "error", text: "This button is missing its details." });
  };
  return (
    <div className="flex flex-col gap-1">
      <Button
        variant={action.kind === "open_page" ? "outline" : "default"}
        size="sm"
        className="h-9 justify-start rounded-full"
        disabled={state.kind === "busy" || state.kind === "done"}
        onClick={() => void go()}
        title={action.detail}
      >
        <Icon aria-hidden />
        {state.kind === "busy" ? "Working…" : action.label}
      </Button>
      {state.kind === "done" || state.kind === "error" ? (
        <span
          className={
            state.kind === "error"
              ? "text-xs text-destructive"
              : "text-xs text-muted-foreground"
          }
          role="status"
        >
          {state.text}
        </span>
      ) : null}
    </div>
  );
}

export const AnswerCard: ToolCallMessagePartComponent<
  AssistantCardArgs,
  AssistantCardResult
> = ({ result }) => {
  if (!result || result.phase === "thinking")
    return (
      <p
        className="flex items-center gap-2 text-sm text-muted-foreground"
        role="status"
      >
        <SparklesIcon
          className="size-4 animate-pulse text-primary"
          aria-hidden
        />
        Looking through events, your profile and Goals…
      </p>
    );
  const { rows, actions } = result.answer;
  return (
    <div className="flex flex-col gap-3">
      {rows.length > 0 ? (
        <ul className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card">
          {rows.map((row) => (
            <li key={row.id} className="relative flex flex-col gap-1 p-3">
              <Link
                href={row.href as Route}
                className="line-clamp-2 text-sm leading-snug font-medium after:absolute after:inset-0 hover:text-primary focus-ring"
              >
                {row.title}
              </Link>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                {row.value ? (
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatMoney(row.value, { compact: true })}
                  </span>
                ) : null}
                {days(row.deadline) ? (
                  <span className="inline-flex items-center gap-0.5 tabular-nums">
                    <HourglassIcon className="size-3" aria-hidden />
                    {days(row.deadline)}
                  </span>
                ) : null}
                {row.fit ? <FitPill status={row.fit} /> : null}
                <SourceLink
                  url={row.sourceUrl}
                  className="relative z-10 -my-2 ml-auto"
                />
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {actions.length > 0 ? (
        <div className="flex flex-col gap-2">
          {actions.map((action) => (
            <ActionButton
              key={`${action.kind}-${action.label}`}
              action={action}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
};
