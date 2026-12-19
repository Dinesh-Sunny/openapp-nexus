"use client";

import {
  AlertCircleIcon,
  CheckIcon,
  LoaderIcon,
  RotateCcwIcon,
  SearchIcon,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Source } from "@/components/assistant-ui/elements/sources.aui";
import { hostOf, safeHref } from "@/components/assistant-ui/utils/href";
import { StepRail } from "@/components/shell/StepRail";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import {
  DEFAULT_QUERY,
  type PlaybookTemplate,
  SEARCH_LIMIT_DEFAULT,
} from "../schema.ts";

type Phase = "loading" | "done" | "error";
type SearchStep = Schema<"PlaybookSearchStep">;

function playbookHref(pathname: string, playbookId: string | null): string {
  if (!playbookId) return pathname;
  return `${pathname}?playbook=${encodeURIComponent(playbookId)}`;
}

function PlaybookCard({
  playbook,
  selected,
  offline,
  startHere,
  onSelect,
}: {
  playbook: PlaybookTemplate;
  selected: boolean;
  offline: boolean;
  startHere: boolean;
  onSelect: () => void;
}) {
  const href = safeHref(playbook.sourceUrl);
  return (
    <Card
      className={
        selected
          ? "h-full ring-2 ring-primary"
          : "h-full transition-colors hover:ring-foreground/25"
      }
      data-selected={selected ? "true" : undefined}
    >
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          {playbook.industry ? (
            <Badge variant="secondary">{playbook.industry}</Badge>
          ) : null}
          {startHere ? <Badge variant="outline">Start here</Badge> : null}
          {offline ? <Badge variant="outline">Offline ranking</Badge> : null}
          {selected ? (
            <Badge>
              <CheckIcon aria-hidden />
              Selected
            </Badge>
          ) : null}
        </div>
        <CardTitle>
          <h2>{playbook.title}</h2>
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {playbook.businessName ?? "Independent business"}
          </span>
          {playbook.owner ? ` · ${playbook.owner}` : null}
        </p>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <div>
          <p className="label text-muted-foreground">What they did</p>
          <p className="mt-1">{playbook.method}</p>
        </div>
        {playbook.result ? (
          <div>
            <p className="label text-muted-foreground">Result</p>
            <p className="mt-1">{playbook.result}</p>
          </div>
        ) : null}
        {playbook.sourceQuote ? (
          <div className="border-l border-line pl-3">
            <p className="label text-muted-foreground">Receipt</p>
            <blockquote className="mt-1 text-sm text-muted-foreground">
              “{playbook.sourceQuote}”
            </blockquote>
            {href ? (
              <Source
                href={href}
                variant="ghost"
                size="sm"
                className="mt-1 h-auto px-0"
              >
                {hostOf(href) ?? href}
              </Source>
            ) : null}
          </div>
        ) : null}
        <div className="mt-auto pt-2">
          <Button
            type="button"
            variant={selected ? "default" : "outline"}
            aria-pressed={selected}
            className="w-full"
            onClick={onSelect}
          >
            {selected ? (
              <>
                <CheckIcon aria-hidden />
                Selected
              </>
            ) : (
              "Choose this playbook"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function PlaybooksExplorer({ spaceName }: { spaceName: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedId = searchParams.get("playbook");

  const [input, setInput] = useState(DEFAULT_QUERY);
  const [activeQuery, setActiveQuery] = useState(DEFAULT_QUERY);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>("loading");
  const [items, setItems] = useState<PlaybookTemplate[]>([]);
  const [steps, setSteps] = useState<SearchStep[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const runId = attempt;
    const run = async () => {
      setPhase("loading");
      setError(null);
      try {
        const { data, error: problem } = await client.GET(
          "/playbook-templates",
          {
            params: {
              query: {
                q: activeQuery.trim() || undefined,
                pageSize: SEARCH_LIMIT_DEFAULT,
              },
            },
            signal: controller.signal,
          },
        );
        if (cancelled || runId !== attempt) return;
        if (problem || !data) {
          setPhase("error");
          setError(
            (problem as Problem | undefined)?.detail ??
              "We could not search playbooks right now.",
          );
          return;
        }
        setItems(data.items);
        setSteps(data.steps ?? []);
        setPhase("done");
      } catch {
        if (cancelled || controller.signal.aborted || runId !== attempt) {
          return;
        }
        setPhase("error");
        setError(
          "We could not reach Openapp. Check your connection and try again.",
        );
      }
    };
    void run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [activeQuery, attempt]);

  const offline = steps.some((step) => step.offline === true);
  const selected = items.find((item) => item.id === selectedId) ?? null;

  const choose = (playbookId: string) => {
    const next = selectedId === playbookId ? null : playbookId;
    router.replace(playbookHref(pathname, next), { scroll: false });
  };

  return (
    <main className="mx-auto w-full max-w-(--max) px-(--side) py-12 sm:py-20">
      <StepRail current={3} />
      <div className="mt-6 max-w-2xl">
        <p className="eyebrow text-muted-foreground">
          Playbooks for {spaceName}
        </p>
        <h1 className="mt-4 font-heading text-4xl leading-tight sm:text-5xl">
          What worked for cafés like yours.
        </h1>
        <p className="mt-4 text-muted-foreground">
          Real plays from real businesses, each with its source and a receipt
          quote. Pick one to carry into your goal.
        </p>
      </div>

      <form
        className="mt-10 max-w-2xl space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          setActiveQuery(input.trim() || DEFAULT_QUERY);
          setAttempt((count) => count + 1);
        }}
      >
        <label htmlFor="playbook-search" className="label block">
          What are you trying to grow?
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            id="playbook-search"
            name="q"
            type="search"
            placeholder="e.g. cafe brunch growth"
            value={input}
            maxLength={200}
            onChange={(event) => setInput(event.target.value)}
            disabled={phase === "loading"}
            className="h-11 text-base"
          />
          <Button
            type="submit"
            disabled={phase === "loading"}
            className="h-11 px-5"
          >
            <SearchIcon aria-hidden />
            {phase === "loading" ? "Searching…" : "Find playbooks"}
          </Button>
        </div>
      </form>

      <div aria-live="polite" className="mt-10">
        {phase === "loading" ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderIcon className="size-4 animate-spin" aria-hidden />
            <span className="shimmer">Finding playbooks that fit…</span>
          </p>
        ) : null}

        {phase === "error" && error ? (
          <Alert variant="destructive" className="max-w-2xl">
            <AlertCircleIcon aria-hidden />
            <AlertTitle>We couldn&apos;t load playbooks</AlertTitle>
            <AlertDescription>
              <p>{error}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setAttempt((count) => count + 1)}
              >
                <RotateCcwIcon aria-hidden />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {phase === "done" && items.length === 0 ? (
          <Card className="max-w-2xl">
            <CardHeader>
              <CardTitle>No playbooks match that yet</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Try a broader search, like “loyalty” or “subscriptions”.
              </p>
            </CardContent>
          </Card>
        ) : null}

        {phase === "done" && items.length > 0 ? (
          <>
            <ul className="grid gap-5 md:grid-cols-3">
              {items.map((playbook, index) => (
                <li key={playbook.id}>
                  <PlaybookCard
                    playbook={playbook}
                    selected={selectedId === playbook.id}
                    offline={offline}
                    startHere={index === 0}
                    onSelect={() => choose(playbook.id)}
                  />
                </li>
              ))}
            </ul>
            {steps.length > 0 ? (
              <section
                aria-label="How these playbooks were found"
                className="mt-8 max-w-2xl rounded-xl border border-line p-4"
              >
                <p className="label text-muted-foreground">
                  How these were found
                </p>
                <ol className="mt-2 space-y-1 text-sm">
                  {steps.map((step) => (
                    <li
                      key={step.step}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">
                        {step.step}
                      </span>
                      <span>{step.model}</span>
                      {step.offline ? (
                        <Badge variant="outline">Offline ranking</Badge>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
          </>
        ) : null}

        {selected ? (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-ash/60 px-4 py-3">
            <p className="text-sm">
              <span className="font-medium">Selected:</span> {selected.title}
            </p>
            <p className="text-sm text-muted-foreground">
              Saved to your plan · next, set your goal
            </p>
          </div>
        ) : null}
      </div>
    </main>
  );
}
