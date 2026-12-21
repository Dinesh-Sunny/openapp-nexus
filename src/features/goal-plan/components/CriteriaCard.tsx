"use client";

import {
  CheckIcon,
  CircleIcon,
  LoaderIcon,
  PencilIcon,
  PlusIcon,
  SearchCheckIcon,
  SparklesIcon,
  Trash2Icon,
  Undo2Icon,
} from "lucide-react";
import { type FormEvent, useState } from "react";
// "What winning takes": the Goal's success criteria as one checklist. The
// Scout drafts them, you confirm once, the Planner writes the to-do list from
// them, and the Checker ticks one only with evidence (OOUX 20 Dec 2026).
import { SourceLink } from "@/components/page/SourceLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { type Criterion, useCriteria } from "../lib/use-criteria.ts";

type Task = Schema<"Task">;

function Row({
  c,
  tasks,
  api,
}: {
  c: Criterion;
  tasks: Task[];
  api: ReturnType<typeof useCriteria>;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(c.text);
  const mine = tasks.filter((t) => t.criterionId === c.id);
  const done = mine.filter((t) => t.status === "done").length;
  const met = c.status === "met";
  const checking = api.busy === `check:${c.id}`;
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || text.trim() === c.text) return setEditing(false);
    if (await api.update(c, { text: text.trim() })) setEditing(false);
  };
  return (
    <li className="group flex items-start gap-3 border-b border-border py-2.5 last:border-b-0">
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
          met
            ? "border-chart-3 bg-chart-3 text-background"
            : "border-border text-muted-foreground",
        )}
      >
        {met ? (
          <CheckIcon className="size-3.5" />
        ) : checking ? (
          <LoaderIcon className="size-3 animate-spin" />
        ) : (
          <CircleIcon className="size-2 fill-current opacity-0" />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {editing ? (
          <form onSubmit={save} className="flex gap-2">
            <Input
              aria-label="Criterion"
              value={text}
              maxLength={200}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setText(c.text);
                  setEditing(false);
                }
              }}
              className="min-h-11"
              autoFocus
            />
            <Button type="submit" className="min-h-11">
              Save
            </Button>
          </form>
        ) : (
          <span
            className={cn(
              "text-sm",
              met ? "text-muted-foreground line-through" : undefined,
            )}
          >
            {c.text}
          </span>
        )}
        <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
          {!c.confirmedAt ? (
            <Badge variant="outline">Draft by the Scout</Badge>
          ) : null}
          {mine.length ? (
            <span className="tabular-nums">
              {done} of {mine.length} {mine.length === 1 ? "Task" : "Tasks"}{" "}
              done
            </span>
          ) : null}
          {c.evidence ? (
            <span className="truncate">From: {c.evidence}</span>
          ) : null}
          {c.sourceUrl ? (
            <SourceLink url={c.sourceUrl} className="-my-2" />
          ) : null}
        </span>
        {c.metNote ? (
          <span
            className={cn(
              "text-xs",
              met ? "text-chart-3" : "text-muted-foreground",
            )}
          >
            {c.metBy === "checker" ? "Checker: " : ""}
            {c.metNote}
          </span>
        ) : null}
      </span>
      <span className="motion-colors flex shrink-0 @4xl:opacity-0 @4xl:group-hover:opacity-100 @4xl:group-focus-within:opacity-100">
        {!met && done > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            className="min-h-11"
            disabled={checking}
            onClick={() => api.check(c)}
          >
            <SearchCheckIcon aria-hidden />
            Check
          </Button>
        ) : null}
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={met ? "Mark as not met" : "Mark as met"}
          title={met ? "Mark as not met" : "Mark as met yourself"}
          onClick={() => api.update(c, { status: met ? "open" : "met" })}
        >
          {met ? <Undo2Icon aria-hidden /> : <CheckIcon aria-hidden />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Edit"
          onClick={() => setEditing(true)}
        >
          <PencilIcon aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-destructive"
          aria-label="Remove"
          onClick={() => api.remove(c)}
        >
          <Trash2Icon aria-hidden />
        </Button>
      </span>
    </li>
  );
}

export function CriteriaCard({
  goalId,
  facts,
  tasks,
}: {
  goalId: string;
  /** Official facts the Workroom holds, to ground the Scout's draft. */
  facts: string[];
  tasks: Task[];
}) {
  const api = useCriteria(goalId);
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const items = api.items ?? [];
  const met = items.filter((c) => c.status === "met").length;
  const unconfirmed = items.some((c) => !c.confirmedAt);
  const planned = tasks.length > 0;
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (await api.add(text.trim())) {
      setText("");
      setAdding(false);
    }
  };
  return (
    <section
      aria-label="What winning takes"
      className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
    >
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="text-base font-medium">What winning takes</h2>
        {items.length ? (
          <span className="text-sm text-muted-foreground tabular-nums">
            {met} of {items.length} met
          </span>
        ) : null}
        {items.length ? (
          <span aria-hidden className="ml-auto flex w-32 gap-1">
            {items.map((c) => (
              <span
                key={c.id}
                className={cn(
                  "h-1.5 flex-1 rounded-full",
                  c.status === "met" ? "bg-chart-3" : "bg-muted",
                )}
              />
            ))}
          </span>
        ) : null}
      </header>

      {api.items === null && !api.error ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-muted-foreground">
            The Scout lists what it takes to win from what's known about this
            Goal: the deadline, what to submit, what judges score. You confirm
            once, then the Planner turns it into a to-do list for your agents.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              className="min-h-11"
              disabled={api.busy === "draft"}
              onClick={() => api.draft(facts)}
            >
              {api.busy === "draft" ? (
                <LoaderIcon className="animate-spin" aria-hidden />
              ) : (
                <SparklesIcon aria-hidden />
              )}
              {api.busy === "draft"
                ? "The Scout is drafting…"
                : "Let the Scout draft them"}
            </Button>
            <Button
              variant="ghost"
              className="min-h-11"
              onClick={() => setAdding(true)}
            >
              Write my own
            </Button>
          </div>
        </div>
      ) : (
        <ul className="flex flex-col">
          {items.map((c) => (
            <Row key={c.id} c={c} tasks={tasks} api={api} />
          ))}
        </ul>
      )}

      {adding ? (
        <form onSubmit={add} className="flex gap-2">
          <Input
            aria-label="What else winning takes"
            placeholder="e.g. Demo video with my own voice"
            value={text}
            maxLength={200}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setAdding(false);
            }}
            className="min-h-11"
            autoFocus
          />
          <Button type="submit" className="min-h-11" disabled={!text.trim()}>
            Add
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11"
            onClick={() => setAdding(false)}
          >
            Cancel
          </Button>
        </form>
      ) : null}

      {items.length ? (
        <footer className="flex flex-wrap items-center gap-2">
          {unconfirmed || !planned ? (
            <Button
              className="min-h-11"
              disabled={api.busy === "plan"}
              onClick={() => api.confirmAndPlan()}
            >
              {api.busy === "plan" ? (
                <LoaderIcon className="animate-spin" aria-hidden />
              ) : null}
              {unconfirmed
                ? "Looks right, make the to-do list"
                : "Make the to-do list"}
            </Button>
          ) : null}
          {unconfirmed ? (
            <Button
              variant="ghost"
              className="min-h-11"
              disabled={api.busy === "draft"}
              onClick={() => api.draft(facts)}
            >
              {api.busy === "draft" ? (
                <LoaderIcon className="animate-spin" aria-hidden />
              ) : (
                <SparklesIcon aria-hidden />
              )}
              Draft again
            </Button>
          ) : null}
          {adding ? null : (
            <Button
              variant="ghost"
              className="min-h-11"
              disabled={items.length >= 8}
              onClick={() => setAdding(true)}
            >
              <PlusIcon aria-hidden />
              Add one
            </Button>
          )}
          {unconfirmed || !planned ? (
            <span className="text-xs text-muted-foreground">
              Nothing runs or spends until you approve the to-do list's budget.
            </span>
          ) : null}
        </footer>
      ) : null}
      {api.error ? (
        <p role="alert" className="text-sm text-destructive">
          {api.error}
        </p>
      ) : null}
    </section>
  );
}
