"use client";

// Tool UI for the idea_profile tool call: what, who it's for and stage, each
// sourced from the user's own words (or "Not stated yet"), plus steps and model.
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { AlertCircleIcon, CheckIcon, LoaderIcon } from "lucide-react";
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
import { IDEA_FIELDS, type IdeaField } from "../schema.ts";
import type { IdeaToolArgs, IdeaToolResult } from "../tool-types.ts";

const FIELD_LABELS: Record<IdeaField, string> = {
  what: "What it is",
  whoFor: "Who it's for",
  stage: "Stage",
};

export const IdeaProfileCard: ToolCallMessagePartComponent<
  IdeaToolArgs,
  IdeaToolResult
> = ({ result, status }) => {
  const phase =
    result?.phase ?? (status.type === "running" ? "streaming" : "error");
  const streaming = phase === "streaming";
  const fields = result?.fields ?? {};
  const steps = result?.steps ?? [];
  const error = result?.error ?? null;
  const model = result?.model ?? modelFor("idea");
  const hasFields = Object.keys(fields).length > 0;

  return (
    <div className="my-2 space-y-3">
      {error ? (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden />
          <AlertTitle>We couldn&apos;t read your idea</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {!error ? (
        <Card>
          <CardHeader>
            <p className="label text-muted-foreground">Idea profile</p>
            <CardTitle>How Openapp reads your idea</CardTitle>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <ModelBadge model={model} label="served by" />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {streaming && !hasFields ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderIcon className="size-4 animate-spin" aria-hidden />
                <span className="shimmer">Reading your idea…</span>
              </p>
            ) : null}

            {hasFields ? (
              <dl className="divide-y divide-border">
                {IDEA_FIELDS.map((field) => {
                  const state = fields[field];
                  return (
                    <div
                      key={field}
                      className="grid grid-cols-1 gap-2 py-4 sm:grid-cols-3 sm:gap-6"
                    >
                      <dt className="label text-muted-foreground">
                        {FIELD_LABELS[field]}
                      </dt>
                      <dd className="space-y-2 sm:col-span-2">
                        {state ? (
                          <>
                            {state.status === "found" && state.value ? (
                              <p>{state.value}</p>
                            ) : (
                              <p className="text-muted-foreground italic">
                                Not stated yet
                              </p>
                            )}
                            {state.source ? (
                              <blockquote className="border-l border-border pl-3 text-sm text-muted-foreground">
                                “{state.source.quote}”
                              </blockquote>
                            ) : null}
                          </>
                        ) : streaming ? (
                          <span className="shimmer text-muted-foreground">
                            Reading…
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : null}

            {steps.length > 0 ? (
              <ReasoningRoot streaming={streaming} className="mb-0">
                <ReasoningTrigger
                  active={streaming}
                  label="How I read it"
                  aria-label="How I read it"
                />
                <ReasoningContent>
                  <ReasoningText>
                    <ol className="space-y-2 py-2">
                      {steps.map((step, index) => (
                        <li
                          key={`${step.step}-${step.label}`}
                          className="flex items-start gap-2 text-sm"
                        >
                          {index === steps.length - 1 && !streaming ? (
                            <CheckIcon
                              className="mt-0.5 size-4 shrink-0"
                              aria-hidden
                            />
                          ) : (
                            <LoaderIcon
                              className="mt-0.5 size-4 shrink-0 animate-spin"
                              aria-hidden
                            />
                          )}
                          <span>
                            <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
                              {step.step.replaceAll("_", " ")}
                            </span>{" "}
                            {step.label}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </ReasoningText>
                </ReasoningContent>
              </ReasoningRoot>
            ) : null}

            {result?.saved ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckIcon className="size-4" aria-hidden />
                Saved to this Space.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
};
