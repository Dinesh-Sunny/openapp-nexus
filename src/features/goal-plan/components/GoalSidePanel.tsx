"use client";

// Shell side panel on goal pages: live planner activity above a thread whose
// composer saves owner rules to the goal (steerGoal), read at the next plan.
import {
  AuiIf,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  type ToolCallMessagePartComponent,
  useAuiState,
} from "@assistant-ui/react";
import { ArrowUpIcon, CheckIcon, SparklesIcon, SquareIcon } from "lucide-react";
import { MarkdownText } from "@/components/assistant-ui/elements/markdown-text";
import { Button } from "@/components/ui/button";
import {
  GOAL_STEER_TOOL,
  type GoalSteerToolArgs,
  type GoalSteerToolResult,
} from "../thread-adapter.ts";
import { PlannerActivity } from "./PlannerActivity.tsx";

const SteerToolCard: ToolCallMessagePartComponent<
  GoalSteerToolArgs,
  GoalSteerToolResult
> = ({ args, result, status }) => {
  const running = status.type === "running" || !result;
  const failed = result?.status === "error";
  return (
    <div className="my-1.5 rounded-xl border border-border bg-card p-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
          {GOAL_STEER_TOOL}
        </span>
        <span className="text-xs text-muted-foreground">
          {running ? "Saving rule…" : failed ? "Not saved" : "Rule saved"}
        </span>
        {!running && !failed ? (
          <CheckIcon className="size-3.5 text-muted-foreground" aria-hidden />
        ) : null}
      </div>
      {args?.rule ? <p className="mt-2">“{args.rule}”</p> : null}
      {result ? (
        <p className="mt-1 text-xs text-muted-foreground">{result.message}</p>
      ) : null}
    </div>
  );
};

const MESSAGE_COMPONENTS = {
  Text: MarkdownText,
  tools: { by_name: { [GOAL_STEER_TOOL]: SteerToolCard } },
};

function GoalMessage() {
  const role = useAuiState((s) => s.message.role);
  if (role === "user") {
    return (
      <MessagePrimitive.Root className="ms-auto max-w-72 rounded-2xl bg-secondary px-3 py-1.5 text-sm text-secondary-foreground">
        <MessagePrimitive.Parts />
      </MessagePrimitive.Root>
    );
  }
  return (
    <MessagePrimitive.Root className="text-sm leading-relaxed">
      <MessagePrimitive.Parts components={MESSAGE_COMPONENTS} />
    </MessagePrimitive.Root>
  );
}

function GoalThread() {
  const isEmpty = useAuiState((s) => s.thread.messages.length === 0);
  return (
    <ThreadPrimitive.Root className="flex min-h-0 flex-1 flex-col">
      <ThreadPrimitive.Viewport className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {isEmpty ? (
          <div className="flex flex-col items-start gap-2 text-sm text-muted-foreground">
            <div className="flex size-8 items-center justify-center rounded-lg bg-muted">
              <SparklesIcon className="size-4" aria-hidden />
            </div>
            <p className="font-medium text-foreground">Steer the planner</p>
            <p>
              Type a rule for this goal, like “No discount offers before
              January”. It is saved to the goal and the planner reads it at its
              next run.
            </p>
          </div>
        ) : null}
        <ThreadPrimitive.Messages>
          {() => <GoalMessage />}
        </ThreadPrimitive.Messages>
      </ThreadPrimitive.Viewport>
      <ThreadPrimitive.ViewportFooter className="border-t border-border p-2">
        <ComposerPrimitive.Root className="flex flex-col gap-2 rounded-xl border border-border bg-card p-2">
          <ComposerPrimitive.Input
            placeholder="Add a rule for this goal"
            className="max-h-32 min-h-12 w-full resize-none bg-transparent px-1 py-1 text-sm outline-none placeholder:text-muted-foreground"
            rows={2}
            aria-label="Goal rule input"
          />
          <div className="flex items-center justify-end">
            <AuiIf condition={(s) => s.thread.isRunning}>
              <ComposerPrimitive.Cancel
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    className="rounded-full"
                    aria-label="Stop"
                  />
                }
              >
                <SquareIcon className="size-3.5 fill-current" />
              </ComposerPrimitive.Cancel>
            </AuiIf>
            <AuiIf condition={(s) => !s.thread.isRunning}>
              <ComposerPrimitive.Send
                render={
                  <Button
                    type="submit"
                    size="icon-sm"
                    className="rounded-full"
                    aria-label="Send rule"
                  />
                }
              >
                <ArrowUpIcon className="size-4" />
              </ComposerPrimitive.Send>
            </AuiIf>
          </div>
        </ComposerPrimitive.Root>
      </ThreadPrimitive.ViewportFooter>
    </ThreadPrimitive.Root>
  );
}

export function GoalSidePanel({ goalId }: { goalId: string }) {
  return (
    <aside
      aria-label="Goal assistant"
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <PlannerActivity goalId={goalId} compact />
      </div>
      <GoalThread />
    </aside>
  );
}
