"use client";

// One job: who posted it, what to do, the pay you keep, and two actions -
// apply with a short note, or message the business first.
import { CheckIcon, MapPinIcon, MessageCircleIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { formatPay } from "../lib/money.ts";
import { marketChanged, useMarket } from "../lib/use-market.ts";
import { Applicants } from "./Applicants.tsx";
import { Chips, Initials, SampleNote, StatusPill } from "./Bits.tsx";

const FORMAT = { online: "Remote", in_person: "In person", hybrid: "Hybrid" };

async function openChat(jobId: string): Promise<string | null> {
  const { data } = await client.POST("/conversations", {
    params: { header: { "Idempotency-Key": crypto.randomUUID() } },
    body: { jobId },
  });
  return data?.id ?? null;
}

function Body({ job }: { job: Schema<"Job"> }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const applied = job.status !== "open";
  const business = job.business?.name ?? "A business";

  const apply = async () => {
    setBusy(true);
    setError(null);
    const { error: problem } = await client
      .POST("/jobs/{jobId}/apply", {
        params: {
          path: { jobId: job.id },
          header: { "Idempotency-Key": crypto.randomUUID() },
        },
        body: note.trim() ? { note: note.trim() } : {},
      })
      .catch(() => ({ error: undefined as unknown }));
    setBusy(false);
    if (problem) {
      setError(
        (problem as Problem | undefined)?.detail ??
          "We could not send your application.",
      );
      return;
    }
    marketChanged();
  };

  const message = async () => {
    setBusy(true);
    const id = await openChat(job.id);
    setBusy(false);
    if (id) router.push(`/get-hired/messages/${id}`);
    else setError("We could not open the conversation.");
  };

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <div className="flex items-start gap-4">
          <Initials name={business} size="lg" square />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-balance">
              {job.title}
            </h1>
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              <span>{business}</span>
              {job.business?.location ? (
                <span className="inline-flex items-center gap-1">
                  <MapPinIcon className="size-3.5" aria-hidden />
                  {job.business.location}
                </span>
              ) : null}
              {job.format ? <span>{FORMAT[job.format]}</span> : null}
              <StatusPill status={job.status} />
            </p>
          </div>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border">
          <div className="flex flex-col gap-0.5 px-4 py-3">
            <dt className="text-xs text-muted-foreground">
              {job.mine ? "You pay, incl. 10% fee" : "You get"}
            </dt>
            <dd className="text-xl font-semibold tabular-nums">
              {formatPay(
                job.mine
                  ? { ...job.price, amount: job.price.amount + job.fee.amount }
                  : job.price,
              )}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 px-4 py-3">
            <dt className="text-xs text-muted-foreground">Due</dt>
            <dd className="font-medium">
              {job.timeSlotAt
                ? new Date(job.timeSlotAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                  })
                : "Flexible"}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 px-4 py-3">
            <dt className="text-xs text-muted-foreground">Category</dt>
            <dd className="font-medium">{job.category ?? "Other"}</dd>
          </div>
        </dl>
      </header>

      <section aria-labelledby="job-brief" className="flex flex-col gap-2">
        <h2 id="job-brief" className="text-lg font-semibold">
          The job
        </h2>
        <p className="text-sm leading-relaxed whitespace-pre-line">
          {job.brief}
        </p>
        {job.skills?.length ? (
          <div className="pt-2">
            <Chips items={job.skills} max={10} />
          </div>
        ) : null}
      </section>

      {job.business?.about ? (
        <section aria-labelledby="job-biz" className="flex flex-col gap-2">
          <h2 id="job-biz" className="text-lg font-semibold">
            About {business}
          </h2>
          <p className="text-sm text-muted-foreground">{job.business.about}</p>
        </section>
      ) : null}

      {job.mine ? (
        <Applicants jobId={job.id} />
      ) : (
        <section
          aria-labelledby="job-act"
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5"
        >
          <h2 id="job-act" className="font-semibold">
            {applied ? "You applied" : "Apply"}
          </h2>
          {applied ? (
            <>
              <p className="flex items-center gap-2 text-sm">
                <CheckIcon className="size-4 text-primary" aria-hidden />
                {job.applicationNote
                  ? `Your note: "${job.applicationNote}"`
                  : "Sent. The business will reply in your messages."}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button className="h-11" onClick={message} disabled={busy}>
                  <MessageCircleIcon aria-hidden />
                  Open messages
                </Button>
                <Button
                  variant="outline"
                  className="h-11"
                  nativeButton={false}
                  render={<Link href="/jobs" />}
                >
                  My jobs
                </Button>
              </div>
            </>
          ) : (
            <>
              <label
                htmlFor="apply-note"
                className="text-sm text-muted-foreground"
              >
                A short note helps (optional): why you, and when you can start.
              </label>
              <Textarea
                id="apply-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={1000}
                className="min-h-24"
                placeholder="I've done this before for... I can start on..."
              />
              {error ? (
                <Alert variant="destructive">
                  <AlertTitle>Not sent</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button className="h-11" onClick={apply} disabled={busy}>
                  {busy ? "Sending…" : `Apply for ${formatPay(job.price)}`}
                </Button>
                <Button
                  variant="outline"
                  className="h-11"
                  onClick={message}
                  disabled={busy}
                >
                  <MessageCircleIcon aria-hidden />
                  Message {business}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Paid to your verified account after the business approves your
                work.
              </p>
            </>
          )}
        </section>
      )}
    </div>
  );
}

export function JobDetail({ jobId }: { jobId: string }) {
  const job = useMarket(
    () => client.GET("/jobs/{jobId}", { params: { path: { jobId } } }),
    [jobId],
    "We could not load this job.",
  );
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/get-hired/jobs" className="hover:text-foreground">
          Find jobs
        </Link>
      </nav>
      {job.phase === "done" && job.data.sample ? <SampleNote /> : null}
      {job.phase === "loading" ? (
        <ListSkeleton rows={2} label="Loading job" />
      ) : null}
      {job.phase === "error" && job.status === 404 ? (
        <EmptyState
          title="This job is not open"
          description="It may have been filled."
          action={
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/get-hired/jobs" />}
            >
              Find jobs
            </Button>
          }
        />
      ) : null}
      {job.phase === "error" && job.status !== 404 ? (
        <ErrorState message={job.message} onRetry={job.reload} />
      ) : null}
      {job.phase === "done" ? <Body job={job.data} /> : null}
    </div>
  );
}
