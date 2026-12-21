"use client";

// Board 5.3 New goal in the Agentbase look: goal target, due date and budget
// cap prefilled from the chosen playbook and Space; submit creates the goal,
// runs the planner and lands on the board.
import {
  AlertCircleIcon,
  BookOpenIcon,
  CheckIcon,
  LoaderIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { GOAL_UNITS } from "../schema.ts";
import { PlannerActivity } from "./PlannerActivity.tsx";

type PlaybookTemplate = Schema<"PlaybookTemplate">;

function defaultDueOn(): string {
  const due = new Date();
  due.setDate(due.getDate() + 90);
  return due.toISOString().slice(0, 10);
}

export function NewGoalForm({
  spaceName,
  template,
  profile,
}: {
  spaceName: string;
  template: PlaybookTemplate | null;
  profile: string[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(template?.title.slice(0, 120) ?? "");
  const [unit, setUnit] = useState("covers_per_week");
  const [value, setValue] = useState("40");
  const [dueOn, setDueOn] = useState(defaultDueOn());
  const [cap, setCap] = useState("60");
  const [busy, setBusy] = useState(false);
  const [planningGoalId, setPlanningGoalId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!template) {
    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-10 @3xl:px-8">
        <header className="min-w-0">
          <h1 className="text-2xl font-medium tracking-tight">New goal</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pick a playbook first, then set the goal it should move.
          </p>
        </header>
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
            <BookOpenIcon
              className="size-5 text-muted-foreground"
              aria-hidden
            />
          </div>
          <h2 className="text-base font-medium">No playbook chosen yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Choose a sourced playbook and carry it into your goal.
          </p>
          <Button
            render={<Link href="/playbooks" />}
            nativeButton={false}
            variant="secondary"
            className="mt-1 rounded-full"
          >
            Browse playbooks
          </Button>
        </div>
      </main>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const numericValue = Number(value);
    const numericCap = Number(cap);
    if (!title.trim() || !unit.trim()) {
      setError("Add a goal title and what we measure.");
      return;
    }
    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setError("Target must be a number greater than zero.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueOn)) {
      setError("Pick a due date.");
      return;
    }
    if (!Number.isInteger(numericCap) || numericCap < 0) {
      setError("Budget cap must be a whole number of credits.");
      return;
    }
    setBusy(true);
    try {
      // createGoal takes a Goal body; the server owns id, space, status and timestamps.
      const body: Schema<"Goal"> = {
        id: "",
        spaceId: "",
        title: title.trim(),
        target: { unit: unit.trim(), value: numericValue },
        dueOn,
        isInFocus: true,
        status: "planned",
        checkInEvery: "weekly",
        maxCheckIns: 12,
        noProgressCheckIns: 3,
        maxCreditsPerCheckIn: numericCap,
        createdAt: "",
        updatedAt: "",
        etag: "",
      };
      const { data: goal, error: goalError } = await client.POST("/goals", {
        params: { header: { "Idempotency-Key": crypto.randomUUID() } },
        body,
      });
      const existing = goalError as Problem | undefined;
      if (existing?.code === "goal_exists" && existing.instance) {
        // Never two of the same Goal: open the one that's already running.
        router.push(existing.instance as Route);
        return;
      }
      if (goalError || !goal) {
        setError(
          (goalError as Problem | undefined)?.detail ??
            "We could not save the goal. Check the fields and try again.",
        );
        setBusy(false);
        return;
      }
      setPlanningGoalId(goal.id);
      const { data: run, error: planError } = await client.POST(
        "/goals/{goalId}/plan",
        {
          params: {
            path: { goalId: goal.id },
            header: { "Idempotency-Key": crypto.randomUUID() },
          },
          body: { templateId: template.id },
        },
      );
      if (planError || !run) {
        setError(
          (planError as Problem | undefined)?.detail ??
            "The goal was saved, but the planner could not write the briefs. Try again from the board.",
        );
        setBusy(false);
        return;
      }
      router.push(`/goals/${goal.id}`);
    } catch {
      setError(
        "We could not reach Openapp. Check your connection and try again.",
      );
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 @3xl:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-medium tracking-tight">New goal</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            One click turns the play into a campaign. Agents write every brief.
            Nothing spends a penny until you approve.
          </p>
        </div>
        <Badge variant="secondary">{spaceName}</Badge>
      </header>

      <div className="mt-6 grid grid-cols-1 gap-4 @workspace:grid-cols-3">
        <Card className="h-fit @workspace:col-span-2">
          <CardHeader>
            <CardTitle>What do you want more of?</CardTitle>
            <CardDescription>
              Set the target, due date and budget cap. The planner writes 3 to 6
              tasks from your chosen playbook.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={submit}>
              <div className="space-y-1.5">
                <label
                  htmlFor="goal-title"
                  className="label text-muted-foreground"
                >
                  Goal title
                </label>
                <Input
                  id="goal-title"
                  value={title}
                  maxLength={120}
                  onChange={(event) => setTitle(event.target.value)}
                  disabled={busy}
                  className="h-9"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-unit"
                    className="label text-muted-foreground"
                  >
                    Target unit
                  </label>
                  <NativeSelect
                    id="goal-unit"
                    value={unit}
                    onChange={(event) => setUnit(event.target.value)}
                    disabled={busy}
                    className="w-full"
                  >
                    {GOAL_UNITS.map((entry) => (
                      <NativeSelectOption key={entry.value} value={entry.value}>
                        {entry.label}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-value"
                    className="label text-muted-foreground"
                  >
                    Target
                  </label>
                  <Input
                    id="goal-value"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step={1}
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                    disabled={busy}
                    className="h-9"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-due"
                    className="label text-muted-foreground"
                  >
                    By when
                  </label>
                  <Input
                    id="goal-due"
                    type="date"
                    value={dueOn}
                    onChange={(event) => setDueOn(event.target.value)}
                    disabled={busy}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-cap"
                    className="label text-muted-foreground"
                  >
                    Budget cap (credits)
                  </label>
                  <Input
                    id="goal-cap"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={cap}
                    onChange={(event) => setCap(event.target.value)}
                    disabled={busy}
                    className="h-9"
                  />
                </div>
              </div>

              {error ? (
                <Alert variant="destructive">
                  <AlertCircleIcon aria-hidden />
                  <AlertTitle>We couldn&apos;t start this plan</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="submit"
                  disabled={busy}
                  className="rounded-full px-4"
                >
                  {busy ? (
                    <>
                      <LoaderIcon className="animate-spin" aria-hidden />
                      Planning…
                    </>
                  ) : (
                    "Save goal and write briefs"
                  )}
                </Button>
                <Button
                  render={<Link href="/playbooks" />}
                  nativeButton={false}
                  type="button"
                  variant="ghost"
                  className="rounded-full"
                >
                  Back to playbooks
                </Button>
              </div>
              {busy ? (
                <p
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <LoaderIcon className="size-4 animate-spin" aria-hidden />
                  <span className="shimmer">
                    Agents are writing every brief. This takes about 15 seconds.
                  </span>
                </p>
              ) : null}
            </form>
            {busy && planningGoalId ? (
              <div className="mt-4 border-t border-border pt-4">
                <p className="label text-muted-foreground">
                  Planner steps, live
                </p>
                <div className="mt-2">
                  <PlannerActivity goalId={planningGoalId} compact />
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <p className="label text-muted-foreground">Chosen playbook</p>
            <CardTitle>
              <h2>{template.title}</h2>
            </CardTitle>
            <CardDescription>
              {template.businessName ?? "Independent business"}
              {template.owner ? ` · ${template.owner}` : null}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="label text-muted-foreground">What they did</p>
              <p className="mt-1">{template.method}</p>
            </div>
            {template.result ? (
              <div>
                <p className="label text-muted-foreground">Result</p>
                <p className="mt-1">{template.result}</p>
              </div>
            ) : null}
            {template.sourceQuote ? (
              <div className="border-l border-border pl-3">
                <p className="label text-muted-foreground">Receipt</p>
                <blockquote className="mt-1 text-sm text-muted-foreground">
                  “{template.sourceQuote}”
                </blockquote>
              </div>
            ) : null}
            {profile.length > 0 ? (
              <div>
                <p className="label text-muted-foreground">From your profile</p>
                <ul className="mt-1 space-y-1 text-sm text-muted-foreground">
                  {profile.slice(0, 3).map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <CheckIcon
                        className="mt-0.5 size-3.5 shrink-0"
                        aria-hidden
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
