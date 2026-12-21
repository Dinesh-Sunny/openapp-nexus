"use client";

// For my business (Win · Discover): paste a link and get a free growth score.
// Past audits of the current Space are listed below.
import { GaugeIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { StageBar } from "@/components/shell/StageBar";
import { useWorkspace } from "@/components/shell/workspace-context";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import type { Problem } from "@/lib/api/index.ts";

function normaliseUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    return url.hostname.includes(".") ? url.toString() : null;
  } catch {
    return null;
  }
}

function PastAudits({ spaceId }: { spaceId: string }) {
  const audits = useApi(
    () => client.GET("/audits", { params: { query: { spaceId } } }),
    [spaceId],
    "We could not load your past scores.",
  );
  if (audits.phase === "loading")
    return <ListSkeleton rows={2} label="Loading past scores" />;
  if (audits.phase === "error") {
    return <ErrorState message={audits.message} onRetry={audits.retry} />;
  }
  const items = audits.data.items ?? [];
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="past-scores" className="flex flex-col gap-3">
      <h2 id="past-scores" className="text-base font-medium">
        Your past scores
      </h2>
      <ul className="motion-stagger grid gap-2">
        {items.map((audit) => (
          <li key={audit.id}>
            <Link
              href={`/business/audits/${audit.id}`}
              className="motion-colors flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm hover:bg-muted focus-ring"
            >
              <span className="min-w-0 truncate">{audit.url}</span>
              <span className="font-semibold tabular-nums">
                {audit.growthScore}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AuditStart() {
  const router = useRouter();
  const { spaceId } = useWorkspace();
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Same-origin handoff (as on the public home): Studio reads the link with
  // the profile agent while the growth score is not available.
  const talkItThrough = () => {
    const url = normaliseUrl(link);
    if (!url) return;
    sessionStorage.setItem("openapp:home-handoff", url);
    router.push("/studio");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const url = normaliseUrl(link);
    if (!url) {
      setError("Paste a website, Instagram or Google listing link.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { data, error: problem } = await client.POST("/audits", {
        params: { header: { "Idempotency-Key": crypto.randomUUID() } },
        body: { url, ...(spaceId ? { spaceId } : {}) },
      });
      if (problem || !data) {
        const status = (problem as Problem | undefined)?.status;
        setError(
          status === 503
            ? "Growth scores are coming soon. You can talk your link through in Studio now."
            : ((problem as Problem | undefined)?.detail ??
                "We could not score that link."),
        );
        setBusy(false);
        return;
      }
      router.push(`/business/audits/${data.id}`);
    } catch {
      setError(
        "We could not reach Openapp. Check your connection and try again.",
      );
      setBusy(false);
    }
  };

  return (
    <div className="motion-stagger mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-12 @3xl:px-8">
      <StageBar mode="win" current={0} />
      <PageHeader
        title="See where your business stands"
        description="Paste your link. We compare you with similar businesses nearby and suggest what to grow first. Free, no sign-up."
      />
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label htmlFor="audit-link" className="sr-only">
          Website, Instagram or Google listing
        </label>
        <div className="flex flex-col gap-2 @lg:flex-row">
          <Input
            id="audit-link"
            inputMode="url"
            autoComplete="url"
            placeholder="yourbusiness.co.uk"
            value={link}
            onChange={(event) => setLink(event.target.value)}
            className="h-11 flex-1"
          />
          <Button
            type="submit"
            disabled={busy}
            className="h-11 rounded-full px-5"
          >
            {busy ? "Scoring..." : "Get my growth score"}
          </Button>
        </div>
        {error ? (
          <Alert variant="destructive" className="motion-fade">
            <AlertTitle>No score yet</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              {normaliseUrl(link) ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={talkItThrough}
                >
                  Talk it through in Studio
                </Button>
              ) : null}
            </AlertDescription>
          </Alert>
        ) : null}
      </form>
      {spaceId ? (
        <PastAudits spaceId={spaceId} />
      ) : (
        <EmptyState
          icon={<GaugeIcon className="size-6" />}
          title="Scores you save show up here"
          description="Add a Space to keep your scores and watch them change."
        />
      )}
    </div>
  );
}
