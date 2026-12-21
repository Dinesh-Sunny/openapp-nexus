"use client";

// The top bar of every Workroom page: where you are, how the Goal is going,
// who is working, what needs you, and a one-line way to ask the main agent.
// Laws of UX: one standout (Needs you, Von Restorff), real progress only
// (goal-gradient, R7/R29), max 5 chunks, familiar breadcrumb + search bar
// (Jakob), 44px targets (Fitts). Everything shown is real Goal or run data.
import { useAui } from "@assistant-ui/react";
import {
  ChevronRightIcon,
  CircleIcon,
  HistoryIcon,
  InboxIcon,
  PanelLeftOpenIcon,
  PanelRightOpenIcon,
  SparklesIcon,
} from "lucide-react";
import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Countdown, endOfDay } from "@/components/Countdown";
import { openRight, setPanel, usePanel } from "@/components/shell/panel-state";
import { useWorkspace } from "@/components/shell/workspace-context";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  goalPulse,
  isPlaybookPick,
  useCriteria,
} from "@/features/goal-plan/client";
import { agentName } from "../lib/runs.ts";
import { useGoalRuns } from "./TeamPages.tsx";
import { useWorkroom } from "./WorkroomProvider.tsx";

function daysLeft(dueOn?: string): number | null {
  if (!dueOn) return null;
  const due = new Date(`${dueOn}T23:59:59`);
  return Math.ceil((due.getTime() - Date.now()) / 86400000);
}

function dueLabel(days: number | null): string | null {
  if (days === null) return null;
  if (days < 0) return `${-days} ${-days === 1 ? "day" : "days"} late`;
  if (days === 0) return "Due today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

const STATUS_LABEL: Record<string, string> = {
  idea: "Idea",
  planned: "Planned",
  running: "Running",
  paused: "Paused",
  done: "Done",
  archived: "Archived",
};

function Tip({
  label,
  children,
}: {
  label: string;
  children: React.ReactElement;
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

/** Goal progress as a small ring: real value against the target. */
function ProgressRing({ share }: { share: number }) {
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 24 24" className="size-6 -rotate-90" aria-hidden>
      <circle
        cx="12"
        cy="12"
        r={r}
        fill="none"
        strokeWidth="3"
        className="stroke-muted"
      />
      <circle
        cx="12"
        cy="12"
        r={r}
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - share)}
        className="motion-ui stroke-primary"
      />
    </svg>
  );
}

function AskBar() {
  const aui = useAui();
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (input.current?.offsetParent) input.current.focus();
        else openRight("chat");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    openRight("chat");
    aui.composer.setText(text.trim());
    setText("");
    input.current?.blur();
  };
  return (
    <form
      onSubmit={submit}
      className="relative hidden min-w-56 flex-1 @6xl:block"
    >
      <SparklesIcon
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <input
        ref={input}
        aria-label="Ask the main agent"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Ask or tell the main agent…"
        className="motion-colors focus-ring h-10 w-full rounded-full border border-border bg-muted pr-14 pl-9 text-sm placeholder:text-muted-foreground"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded border border-border px-1.5 text-xs text-muted-foreground">
        ⌘K
      </kbd>
    </form>
  );
}

export function WorkroomHeader({ goalId }: { goalId: string }) {
  const { spaceName } = useWorkspace();
  const goal = useWorkroom((s) => s.goal);
  const room = useWorkroom((s) => s.room);
  const activity = useWorkroom((s) => s.activity.length);
  const left = usePanel("left");
  const right = usePanel("right");
  const { runs } = useGoalRuns(goalId);

  const waiting =
    room?.sections
      .find((s) => s.kind === "decisions")
      ?.items.filter((i) => i.status !== "done" && !isPlaybookPick(i)).length ??
    0;
  const live = (runs ?? []).filter(
    (r) => r.status === "running" || r.status === "waiting",
  );
  const working = [...new Set(live.map((r) => agentName(r.agentId)))];

  const stepItems =
    room?.sections.find((s) => s.kind === "progress")?.items ?? [];
  const crit = useCriteria(goalId).items ?? [];
  const pulse = goal
    ? goalPulse(
        goal,
        crit.length
          ? {
              done: crit.filter((c) => c.status === "met").length,
              total: crit.length,
              criteria: true,
            }
          : {
              done: stepItems.filter((i) => i.status === "done").length,
              total: stepItems.length,
            },
      )
    : null;
  const due = dueLabel(daysLeft(goal?.dueOn));
  const deadline = useMemo(
    () => (goal?.dueOn ? endOfDay(goal.dueOn) : null),
    [goal?.dueOn],
  );

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background px-4">
      {left === "hidden" ? (
        <Tip label="Show sidebar (Ctrl or Cmd + B)">
          <button
            type="button"
            aria-label="Show sidebar"
            onClick={() => setPanel("left", "open")}
            className="motion-colors focus-ring flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"
          >
            <PanelLeftOpenIcon className="size-4" aria-hidden />
          </button>
        </Tip>
      ) : null}

      {/* Where you are */}
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 shrink items-center gap-1 text-sm"
      >
        <span className="hidden truncate text-muted-foreground @7xl:inline">
          {spaceName}
        </span>
        <ChevronRightIcon
          className="hidden size-3.5 shrink-0 text-muted-foreground @7xl:inline"
          aria-hidden
        />
        <Tooltip>
          <TooltipTrigger
            render={
              <Link
                href={`/goals/${goalId}`}
                className="focus-ring max-w-72 truncate rounded font-medium hover:underline @6xl:max-w-96"
              />
            }
          >
            {goal?.title ?? "Goal"}
          </TooltipTrigger>
          <TooltipContent
            side="bottom"
            className="max-w-sm flex-col items-start"
          >
            <span className="font-medium">{goal?.title}</span>
            {goal?.dueOn ? (
              <span>
                Due{" "}
                {new Date(`${goal.dueOn}T12:00:00`).toLocaleDateString(
                  undefined,
                  { day: "numeric", month: "short", year: "numeric" },
                )}
                {due ? ` · ${due}` : ""}
              </span>
            ) : null}
          </TooltipContent>
        </Tooltip>
      </nav>

      {/* How it's going: real progress, deadline, status */}
      {goal ? (
        <Tip label={pulse?.detail ?? ""}>
          <Link
            href={`/goals/${goalId}`}
            className="motion-colors focus-ring hidden h-11 shrink-0 items-center gap-2 rounded-full border border-border px-3 text-sm hover:bg-muted @3xl:flex"
          >
            <ProgressRing share={pulse?.share ?? 0} />
            <span className="whitespace-nowrap tabular-nums">
              {pulse?.label}
            </span>
            {deadline ? (
              <Countdown target={deadline} className="text-muted-foreground" />
            ) : null}
            <Badge variant="outline" className="ml-1">
              {STATUS_LABEL[goal.status] ?? goal.status}
            </Badge>
          </Link>
        </Tip>
      ) : null}

      {right === "open" ? <div className="flex-1" /> : <AskBar />}
      {right === "open" ? null : <div className="flex-1 @6xl:hidden" />}
      {right === "open" ? null : (
        <Tip label="Ask the main agent (Ctrl or Cmd + K)">
          <button
            type="button"
            aria-label="Ask the main agent"
            onClick={() => openRight("chat")}
            className="motion-colors focus-ring flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted @6xl:hidden"
          >
            <SparklesIcon className="size-4" aria-hidden />
          </button>
        </Tip>
      )}

      {/* Who is working right now */}
      <Tip
        label={
          working.length
            ? `Working now: ${working.join(", ")}`
            : "No agent is running right now"
        }
      >
        <Link
          href={`/goals/${goalId}/agents`}
          className="motion-colors focus-ring hidden h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm text-muted-foreground whitespace-nowrap hover:bg-muted @4xl:flex"
        >
          <CircleIcon
            className={`size-2 fill-current ${working.length ? "animate-pulse text-chart-3" : "text-muted-foreground"}`}
            aria-hidden
          />
          {working.length ? `${working.length} working` : "Agents idle"}
        </Link>
      </Tip>

      {/* The one standout: what needs you */}
      <Link
        href={`/goals/${goalId}/review`}
        className={`motion-colors focus-ring flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium ${
          waiting
            ? "bg-primary text-primary-foreground hover:bg-primary/90"
            : "border border-border text-muted-foreground hover:bg-muted"
        }`}
      >
        <InboxIcon className="size-4" aria-hidden />
        {waiting ? `${waiting} need you` : "All clear"}
      </Link>

      <Tip label="Activity: every change, with Undo">
        <Link
          href={`/goals/${goalId}/activity`}
          aria-label={`Activity, ${activity} changes`}
          className="motion-colors focus-ring relative flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <HistoryIcon className="size-4" aria-hidden />
          {activity ? (
            <span
              className="absolute top-1.5 right-1.5 size-2 rounded-full bg-primary"
              aria-hidden
            />
          ) : null}
        </Link>
      </Tip>

      {right === "hidden" ? (
        <Tip label="Show agent panel (Ctrl or Cmd + .)">
          <button
            type="button"
            aria-label="Show agent panel"
            onClick={() => setPanel("right", "open")}
            className="motion-colors focus-ring flex size-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted"
          >
            <PanelRightOpenIcon className="size-4" aria-hidden />
          </button>
        </Tip>
      ) : null}
    </header>
  );
}
