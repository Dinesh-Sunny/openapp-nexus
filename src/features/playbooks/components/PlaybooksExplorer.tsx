"use client";

import {
  AlertCircleIcon,
  BookOpenIcon,
  LoaderIcon,
  RotateCcwIcon,
  SearchIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { safeHref } from "@/components/assistant-ui/utils/href";
import { PageHeader } from "@/components/page/PageHeader";
import { SourceLink } from "@/components/page/SourceLink";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import {
  DEFAULT_QUERY,
  type PlaybookTemplate,
  SEARCH_LIMIT_DEFAULT,
} from "../schema.ts";

type Phase = "loading" | "done" | "error";
type SearchStep = Schema<"PlaybookSearchStep">;

function PlaybookCard({
  playbook,
  offline,
  startHere,
}: {
  playbook: PlaybookTemplate;
  offline: boolean;
  startHere: boolean;
}) {
  const href = safeHref(playbook.sourceUrl);
  return (
    <article className="flex h-full flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {playbook.industry ? (
              <span className="font-medium text-foreground">
                {playbook.industry}
              </span>
            ) : null}
            {startHere ? <span>· Best match</span> : null}
            {offline ? <span>· Offline ranking</span> : null}
          </div>
          <h2 className="text-base leading-snug font-medium">
            {playbook.title}
          </h2>
          <p className="truncate text-xs text-muted-foreground">
            {playbook.businessName ?? "Independent business"}
            {playbook.owner ? ` · ${playbook.owner}` : null}
          </p>
        </div>
        {href ? <SourceLink url={href} className="-mt-1 -mr-1" /> : null}
      </div>
      <p className="line-clamp-4 text-sm text-muted-foreground">
        {playbook.method}
      </p>
      {playbook.result ? (
        <p className="mt-auto border-t border-border pt-3 text-sm font-medium">
          {playbook.result}
        </p>
      ) : null}
    </article>
  );
}

function LoadingCards() {
  return (
    <div role="status" aria-live="polite">
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <LoaderIcon className="size-4 animate-spin" aria-hidden />
        <span className="shimmer">Finding playbooks that fit…</span>
      </p>
      <div className="mt-4 grid grid-cols-1 gap-4 @workspace:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-64 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function PlaybooksExplorer({ spaceName }: { spaceName: string }) {
  const searchParams = useSearchParams();

  const initialQuery = searchParams.get("q")?.trim() || DEFAULT_QUERY;
  const [input, setInput] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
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

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 @3xl:px-8">
      <PageHeader
        title="Playbooks"
        count={phase === "done" ? items.length : undefined}
        description={`What worked for businesses like ${spaceName === "Your space" ? "yours" : spaceName}. Your agents use these as know-how when they plan.`}
        actions={
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setActiveQuery(input.trim() || DEFAULT_QUERY);
              setAttempt((count) => count + 1);
            }}
          >
            <div className="relative">
              <SearchIcon
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <Input
                id="playbook-search"
                name="q"
                type="search"
                placeholder="Search playbooks"
                aria-label="Search playbooks"
                value={input}
                maxLength={200}
                onChange={(event) => setInput(event.target.value)}
                disabled={phase === "loading"}
                className="h-9 w-56 rounded-full bg-muted/40 pl-9 text-sm"
              />
            </div>
            <Button
              type="submit"
              disabled={phase === "loading"}
              className="h-9 rounded-full px-4"
            >
              {phase === "loading" ? "Searching…" : "Find playbooks"}
            </Button>
          </form>
        }
      />

      <div aria-live="polite" className="mt-6">
        {phase === "loading" ? <LoadingCards /> : null}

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
                className="mt-3 rounded-full"
                onClick={() => setAttempt((count) => count + 1)}
              >
                <RotateCcwIcon aria-hidden />
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {phase === "done" && items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
              <BookOpenIcon
                className="size-5 text-muted-foreground"
                aria-hidden
              />
            </div>
            <h2 className="text-base font-medium">
              No playbooks match that yet
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground">
              Try a broader search, like “loyalty” or “subscriptions”.
            </p>
            <Button
              type="button"
              variant="secondary"
              className="mt-1 rounded-full"
              onClick={() => {
                setInput(DEFAULT_QUERY);
                setActiveQuery(DEFAULT_QUERY);
                setAttempt((count) => count + 1);
              }}
            >
              Reset search
            </Button>
          </div>
        ) : null}

        {phase === "done" && items.length > 0 ? (
          <>
            <ul className="motion-stagger grid grid-cols-1 gap-4 @workspace:grid-cols-3">
              {items.map((playbook, index) => (
                <li key={playbook.id}>
                  <PlaybookCard
                    playbook={playbook}
                    offline={offline}
                    startHere={index === 0}
                  />
                </li>
              ))}
            </ul>
            {steps.length > 0 ? (
              <section
                aria-label="How these playbooks were found"
                className="mt-6 max-w-2xl rounded-xl border border-border p-4"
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
                      <span className="font-mono text-xs uppercase text-muted-foreground">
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
      </div>
    </main>
  );
}
