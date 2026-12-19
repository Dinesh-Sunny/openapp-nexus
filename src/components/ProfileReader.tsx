"use client";

import {
  AlertCircleIcon,
  CheckIcon,
  LoaderIcon,
  RotateCcwIcon,
  WrenchIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  ReasoningContent,
  ReasoningRoot,
  ReasoningText,
  ReasoningTrigger,
} from "@/components/assistant-ui/elements/reasoning";
import { Source } from "@/components/assistant-ui/elements/sources.aui";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { ReadLinkEvent } from "@/lib/profile/events";
import {
  PROFILE_FIELDS,
  type Profile,
  type ProfileField,
} from "@/lib/profile/schema";

const FIELD_LABELS: Record<ProfileField, string> = {
  whatTheySell: "What they sell",
  whoTo: "Who it's for",
  where: "Where",
  priceLevel: "Price level",
  voice: "Voice",
  proof: "Proof",
};

type FieldState = {
  status: "found" | "not_found";
  value: Profile[ProfileField]["value"];
  source: Profile[ProfileField]["source"];
};

type StepState = {
  step: string;
  status: "start" | "done" | "failed";
  label: string;
};

type Phase = "idle" | "streaming" | "done" | "error";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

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

export function ProfileReader() {
  const [url, setUrl] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [fields, setFields] = useState<
    Partial<Record<ProfileField, FieldState>>
  >({});
  const [steps, setSteps] = useState<StepState[]>([]);
  const [error, setError] = useState<{ code: string; message: string } | null>(
    null,
  );
  const [result, setResult] = useState<{
    spaceId: string;
    agentRunId: string;
  } | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const applyEvent = (event: ReadLinkEvent) => {
    if (event.type === "step") {
      setSteps((current) => {
        const next = current.filter((item) => item.step !== event.step);
        return [
          ...next,
          { step: event.step, status: event.status, label: event.label },
        ];
      });
      return;
    }
    if (event.type === "field") {
      setFields((current) => ({
        ...current,
        [event.field]: {
          status: event.status,
          value: event.value,
          source: event.source,
        },
      }));
      return;
    }
    if (event.type === "done") {
      setResult({ spaceId: event.spaceId, agentRunId: event.agentRunId });
      setPhase("done");
      return;
    }
    if (event.type === "error") {
      setError({ code: event.code, message: event.message });
      setPhase("error");
    }
  };

  const runRead = async (target: string) => {
    const trimmed = target.trim();
    if (!trimmed) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("streaming");
    setFields({});
    setSteps([]);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/spaces/read-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        let message = "We could not read that link. Try again.";
        try {
          const problem = (await response.json()) as {
            detail?: string;
            message?: string;
          };
          message = problem.detail ?? problem.message ?? message;
        } catch {
          // Keep the generic message when the body is not JSON.
        }
        setError({ code: "request_failed", message });
        setPhase("error");
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (line.trim()) applyEvent(JSON.parse(line) as ReadLinkEvent);
        }
      }
      if (buffer.trim()) applyEvent(JSON.parse(buffer) as ReadLinkEvent);
    } catch {
      if (controller.signal.aborted) return;
      setError({
        code: "network_error",
        message:
          "We could not reach Openapp. Check your connection and try again.",
      });
      setPhase("error");
    }
  };

  const streaming = phase === "streaming";
  const hasCard =
    streaming || Object.keys(fields).length > 0 || steps.length > 0;

  return (
    <main className="mx-auto w-full max-w-(--max) px-(--side) py-12 sm:py-20">
      <div className="max-w-2xl">
        <p className="eyebrow text-muted-foreground">Step 1</p>
        <h1 className="mt-4 font-heading text-4xl leading-tight sm:text-5xl">
          Paste your link. We&apos;ll read your business.
        </h1>
        <p className="mt-4 text-muted-foreground">
          We read your public page and pull out what you sell, who it&apos;s for
          and how you sound — every field backed by a quote from the page.
        </p>
      </div>

      <form
        className="mt-10 max-w-2xl space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          void runRead(url);
        }}
      >
        <label htmlFor="business-link" className="label block">
          Paste your website or Instagram link
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            id="business-link"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://yourcafe.co.uk"
            required
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            disabled={streaming}
            className="h-11 text-base"
          />
          <Button type="submit" disabled={streaming} className="h-11 px-5">
            {streaming ? "Reading…" : "Read profile"}
          </Button>
        </div>
      </form>

      <div aria-live="polite" className="mt-8 max-w-3xl space-y-6">
        {streaming && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderIcon className="size-4 animate-spin" aria-hidden />
            <span className="shimmer">Reading the page…</span>
          </p>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden />
            <AlertTitle>We couldn&apos;t read that link</AlertTitle>
            <AlertDescription>
              <p>{error.message}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => void runRead(url)}
              >
                <RotateCcwIcon aria-hidden />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {phase === "done" && result && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckIcon className="size-4" aria-hidden />
            Saved to your workspace.
          </p>
        )}

        {hasCard && (
          <Card>
            <CardHeader>
              <p className="eyebrow text-muted-foreground">Business profile</p>
              <CardTitle>How Openapp reads you</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <dl className="divide-y divide-line">
                {PROFILE_FIELDS.map((field) => {
                  const state = fields[field];
                  return (
                    <div
                      key={field}
                      className="grid gap-2 py-4 sm:grid-cols-3 sm:gap-6"
                    >
                      <dt className="label text-muted-foreground">
                        {FIELD_LABELS[field]}
                      </dt>
                      <dd className="space-y-2 sm:col-span-2">
                        {state ? (
                          <>
                            <FieldValue field={field} state={state} />
                            {state.source && (
                              <div className="space-y-1 border-l border-line pl-3">
                                <blockquote className="text-sm text-muted-foreground">
                                  “{state.source.quote}”
                                </blockquote>
                                <Source
                                  href={state.source.url}
                                  variant="ghost"
                                  size="sm"
                                  className="h-auto px-0"
                                >
                                  {hostOf(state.source.url)}
                                </Source>
                              </div>
                            )}
                          </>
                        ) : streaming ? (
                          <span className="shimmer text-muted-foreground">
                            Reading…
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>

              {steps.length > 0 && (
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
                            </span>
                          </li>
                        ))}
                      </ol>
                    </ReasoningText>
                  </ReasoningContent>
                </ReasoningRoot>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
