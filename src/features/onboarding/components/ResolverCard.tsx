"use client";

// Agent card for the space resolver: decision, because line, served model and
// the resolver's steps. Rendered as a tool UI inside the Studio thread.
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import {
  AlertCircleIcon,
  CheckIcon,
  LoaderIcon,
  RouteIcon,
} from "lucide-react";
import {
  ReasoningContent,
  ReasoningRoot,
  ReasoningText,
  ReasoningTrigger,
} from "@/components/assistant-ui/elements/reasoning";
import { ModelBadge } from "@/components/ModelBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { modelFor } from "@/lib/ai/models";
import type { ResolveToolArgs, ResolveToolResult } from "../tool-types.ts";

const DECISION_TITLE: Record<string, string> = {
  use_existing: "Using an existing Space",
  create_new: "Starting a new Space",
  ask: "One question before we start",
};

export const ResolverCard: ToolCallMessagePartComponent<
  ResolveToolArgs,
  ResolveToolResult
> = ({ result, status }) => {
  const phase =
    result?.phase ?? (status.type === "running" ? "running" : "error");
  const resolution = result?.resolution ?? null;
  const run = resolution?.run;
  const model = run?.modelVersion ?? modelFor("resolve");
  const steps = run?.steps ?? [];
  const streaming = phase === "running";
  const seconds =
    run?.durationMs !== undefined
      ? `${(run.durationMs / 1000).toFixed(1)}s`
      : null;

  return (
    <div className="my-2 space-y-3">
      {phase === "error" ? (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden />
          <AlertTitle>We couldn&apos;t route that message</AlertTitle>
          <AlertDescription>
            {result?.error ?? "Try sending it again."}
          </AlertDescription>
        </Alert>
      ) : (
        <Card>
          <CardHeader>
            <p className="label flex items-center gap-1.5 text-muted-foreground">
              <RouteIcon className="size-3.5" aria-hidden />
              Space routing
            </p>
            <CardTitle>
              {resolution
                ? DECISION_TITLE[resolution.decision]
                : "Routing your message"}
            </CardTitle>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <ModelBadge model={model} label="served by" />
              {seconds ? <span>{seconds}</span> : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {streaming ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderIcon className="size-4 animate-spin" aria-hidden />
                <span className="shimmer">Reading your message…</span>
              </p>
            ) : null}
            {resolution ? (
              <p className="text-sm">
                <span className="text-muted-foreground">Because: </span>
                {resolution.reason}
              </p>
            ) : null}
            {steps.length > 0 ? (
              <ReasoningRoot streaming={streaming} className="mb-0">
                <ReasoningTrigger
                  active={streaming}
                  label="How I routed it"
                  aria-label="How I routed it"
                />
                <ReasoningContent>
                  <ReasoningText>
                    <ol className="space-y-2 py-2">
                      {steps.map((step) => (
                        <li
                          key={`${step.action}-${step.occurredAt}`}
                          className="flex items-start gap-2 text-sm"
                        >
                          {step.occurredAt ===
                          run?.steps?.at(-1)?.occurredAt ? (
                            <CheckIcon
                              className="mt-0.5 size-4 shrink-0"
                              aria-hidden
                            />
                          ) : (
                            <RouteIcon
                              className="mt-0.5 size-4 shrink-0"
                              aria-hidden
                            />
                          )}
                          <span>
                            {step.action}
                            <span className="block text-muted-foreground">
                              {step.because}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </ReasoningText>
                </ReasoningContent>
              </ReasoningRoot>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
