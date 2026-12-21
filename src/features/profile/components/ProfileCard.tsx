"use client";

import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import {
  AlertCircleIcon,
  CheckIcon,
  LoaderIcon,
  WrenchIcon,
} from "lucide-react";
import {
  ReasoningContent,
  ReasoningRoot,
  ReasoningText,
  ReasoningTrigger,
} from "@/components/assistant-ui/elements/reasoning";
import { Source } from "@/components/assistant-ui/elements/sources.aui";
import { hostOf, safeHref } from "@/components/assistant-ui/utils/href";
import { ModelBadge } from "@/components/ModelBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { modelFor } from "@/lib/ai/models";
import { PROFILE_FIELDS, type Profile, type ProfileField } from "../schema.ts";
import type { FieldState } from "../stream.ts";
import type {
  ReadLinkToolArgs,
  ReadLinkToolResult,
} from "../thread-adapter.ts";

const FIELD_LABELS: Record<ProfileField, string> = {
  whatTheySell: "What they sell",
  whoTo: "Who it's for",
  where: "Where",
  priceLevel: "Price level",
  voice: "Voice",
  proof: "Proof",
};

function FieldValue({
  field,
  state,
}: {
  field: ProfileField;
  state: FieldState;
}) {
  if (state.status === "not_found" || state.value === null) {
    return (
      <p className="text-muted-foreground italic">Not found on the page</p>
    );
  }
  if (field === "proof" && Array.isArray(state.value)) {
    return (
      <ul className="space-y-1">
        {state.value.map((quote) => (
          <li key={quote}>“{quote}”</li>
        ))}
      </ul>
    );
  }
  return <p>{String(state.value)}</p>;
}

function SourceLine({ source }: { source: Profile["voice"]["source"] }) {
  if (!source) return null;
  const href = safeHref(source.url);
  return (
    <div className="space-y-1 border-l border-border pl-3">
      <blockquote className="text-sm text-muted-foreground">
        “{source.quote}”
      </blockquote>
      {href ? (
        <Source href={href} variant="ghost" size="sm" className="h-auto px-0">
          {hostOf(href) ?? href}
        </Source>
      ) : null}
    </div>
  );
}

function servedModel(result: ReadLinkToolResult | undefined): string | null {
  const modelStep = result?.steps.find(
    (step) => step.step === "model" && step.status === "done",
  );
  if (!modelStep) return null;
  return modelStep.label.replace(/^Profile fields read with\s+/i, "");
}

/** Tool UI for the read_link tool call: profile fields, sources, steps, model. */
export const ProfileCard: ToolCallMessagePartComponent<
  ReadLinkToolArgs,
  ReadLinkToolResult
> = ({ args, result, status }) => {
  const streaming = status.type === "running" || result?.phase === "streaming";
  const fields = result?.fields ?? {};
  const steps = result?.steps ?? [];
  const error = result?.error ?? null;
  const model = servedModel(result) ?? modelFor("profile");
  const pageHref = safeHref(result?.url ?? args?.url ?? "");
  const hasFields = Object.keys(fields).length > 0;

  return (
    <div className="my-2 space-y-3">
      {error ? (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden />
          <AlertTitle>We couldn&apos;t read that link</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      ) : null}

      {!error && (streaming || hasFields || steps.length > 0) ? (
        <Card>
          <CardHeader>
            <p className="label text-muted-foreground">Business profile</p>
            <CardTitle>How Openapp reads you</CardTitle>
            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              {pageHref ? (
                <Source
                  href={pageHref}
                  variant="ghost"
                  size="sm"
                  className="h-auto px-0"
                >
                  {hostOf(pageHref) ?? pageHref}
                </Source>
              ) : null}
              <ModelBadge model={model} label="served by" />
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {streaming && !hasFields ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <LoaderIcon className="size-4 animate-spin" aria-hidden />
                <span className="shimmer">Reading the page…</span>
              </p>
            ) : null}

            {hasFields ? (
              <dl className="divide-y divide-border">
                {PROFILE_FIELDS.map((field) => {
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
                            <FieldValue field={field} state={state} />
                            <SourceLine source={state.source} />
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
                      {steps.map((step) => (
                        <li
                          key={step.step}
                          className="flex items-start gap-2 text-sm"
                        >
                          {step.status === "done" ? (
                            <CheckIcon
                              className="mt-0.5 size-4 shrink-0"
                              aria-hidden
                            />
                          ) : step.status === "failed" ? (
                            <AlertCircleIcon
                              className="mt-0.5 size-4 shrink-0"
                              aria-hidden
                            />
                          ) : step.step === "model" ? (
                            <WrenchIcon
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
                            {step.step === "model" ? (
                              <ModelBadge model={model} className="ml-2" />
                            ) : null}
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
                Saved to your workspace.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
};
