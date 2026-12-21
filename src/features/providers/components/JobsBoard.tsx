"use client";

// Creator side (boards 9.0/9.1/9.4/9.5/9.6): job offers for the demo creator,
// job brief card, Accept -> Approval card -> consumed once -> Accepted, and
// "Can't make it" -> declined (the task stays offered to others).
import {
  AlertCircleIcon,
  BriefcaseIcon,
  CalendarClockIcon,
  CheckIcon,
  MapPinIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { StageBar } from "@/components/shell/StageBar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";
import { formatMoney } from "../lib/format-money.ts";

type Provider = Schema<"Provider">;
type ProviderJob = Schema<"ProviderJob">;
type Approval = Schema<"Approval">;

const JOB_STATUS_LABEL: Record<ProviderJob["status"], string> = {
  proposed: "Proposed",
  offered: "Offered",
  accepted: "Accepted",
  declined: "Declined",
  taken: "Taken",
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function dueLabel(task: ProviderJob["task"]): string {
  if (task.dueAt) return formatDate(task.dueAt);
  return "Flexible";
}

export function JobsBoard() {
  const searchParams = useSearchParams();
  const requested = searchParams.get("provider");
  const [providers, setProviders] = useState<Provider[]>([]);
  const [providerId, setProviderId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<ProviderJob[]>([]);
  const [phase, setPhase] = useState<"loading" | "done" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [approval, setApproval] = useState<Approval | null>(null);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadProviders = async () => {
      try {
        const { data, error: problem } = await client.GET("/providers");
        if (cancelled) return;
        if (problem || !data) {
          setPhase("error");
          setError(
            (problem as Problem | undefined)?.detail ??
              "We could not load creators.",
          );
          return;
        }
        setProviders(data.items);
        if (data.items.length === 0) setPhase("done");
        const chosen =
          data.items.find((item) => item.id === requested) ??
          data.items[0] ??
          null;
        setProviderId(chosen?.id ?? null);
      } catch {
        if (cancelled) return;
        setPhase("error");
        setError(
          "We could not reach Openapp. Check your connection and try again.",
        );
      }
    };
    void loadProviders();
    return () => {
      cancelled = true;
    };
  }, [requested]);

  useEffect(() => {
    if (!providerId) return;
    let cancelled = false;
    const runId = attempt;
    const loadJobs = async () => {
      try {
        const { data, error: problem } = await client.GET(
          "/providers/{providerId}/jobs",
          { params: { path: { providerId } } },
        );
        if (cancelled || runId !== attempt) return;
        if (problem || !data) {
          setPhase("error");
          setError(
            (problem as Problem | undefined)?.detail ??
              "We could not load these jobs.",
          );
          return;
        }
        setJobs(data.items);
        setPhase("done");
        setError(null);
      } catch {
        if (cancelled) return;
        setPhase("error");
        setError(
          "We could not reach Openapp. Check your connection and try again.",
        );
      }
    };
    void loadJobs();
    return () => {
      cancelled = true;
    };
  }, [providerId, attempt]);

  const provider = providers.find((item) => item.id === providerId) ?? null;

  const refresh = () => setAttempt((count) => count + 1);

  useEffect(() => {
    const onSpaceChange = () => setAttempt((count) => count + 1);
    window.addEventListener(SPACE_CHANGED_EVENT, onSpaceChange);
    return () => window.removeEventListener(SPACE_CHANGED_EVENT, onSpaceChange);
  }, []);

  const accept = async (job: ProviderJob) => {
    setBusy(job.id);
    setActionError(null);
    try {
      const { data, error: problem } = await client.POST(
        "/matches/{matchId}/accept",
        {
          params: {
            path: { matchId: job.id },
            header: { "Idempotency-Key": crypto.randomUUID() },
          },
        },
      );
      if (problem || !data) {
        setActionError(
          (problem as Problem | undefined)?.detail ??
            "We could not start that accept.",
        );
        refresh();
        return;
      }
      setApproval(data);
    } catch {
      setActionError(
        "We could not reach Openapp. Check your connection and try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const confirmAccept = async () => {
    if (!approval) return;
    setConfirming(true);
    setActionError(null);
    try {
      const { data, error: problem } = await client.POST(
        "/approvals/{approvalId}/decide",
        {
          params: {
            path: { approvalId: approval.id },
            header: {
              "If-Match": approval.etag,
              "Idempotency-Key": crypto.randomUUID(),
            },
          },
          body: { decision: "approve" },
        },
      );
      if (problem || !data) {
        setActionError(
          (problem as Problem | undefined)?.detail ??
            "We could not confirm that accept.",
        );
        setApproval(null);
        refresh();
        return;
      }
      setApproval(null);
      refresh();
    } catch {
      setActionError(
        "We could not reach Openapp. Check your connection and try again.",
      );
    } finally {
      setConfirming(false);
    }
  };

  const decline = async (job: ProviderJob) => {
    setBusy(job.id);
    setActionError(null);
    try {
      const { error: problem } = await client.POST(
        "/matches/{matchId}/decline",
        {
          params: {
            path: { matchId: job.id },
            header: { "Idempotency-Key": crypto.randomUUID() },
          },
        },
      );
      if (problem) {
        setActionError(
          (problem as Problem | undefined)?.detail ??
            "We could not record that.",
        );
      }
      setApproval(null);
      refresh();
    } catch {
      setActionError(
        "We could not reach Openapp. Check your connection and try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const offered = jobs.filter((job) => job.status === "offered");
  const accepted = jobs.filter((job) => job.status === "accepted");
  const declined = jobs.filter((job) => job.status === "declined");

  if (phase === "loading" && providers.length === 0) {
    return (
      <main
        className="mx-auto w-full max-w-3xl px-4 py-12 @3xl:px-8"
        role="status"
        aria-live="polite"
      >
        <Skeleton className="h-8 w-40" />
        <Skeleton className="mt-3 h-4 w-64" />
        <Skeleton className="mt-6 h-40 rounded-xl" />
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 @3xl:px-8">
      <div className="mb-6">
        <StageBar mode="get_hired" current={2} />
      </div>
      <PageHeader
        title="My jobs"
        badge={
          providers.length > 0 ? (
            <Badge variant="outline">Demo</Badge>
          ) : undefined
        }
        description="Jobs offered to you, and the ones you have taken on. You keep your full price."
      />

      {providers.length > 0 ? (
        <section aria-label="Choose profile" className="mt-4">
          <p className="label text-muted-foreground">Viewing as</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {providers.map((item) => {
              const active = item.id === providerId;
              return (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  className="rounded-full"
                  aria-pressed={active}
                  onClick={() => {
                    setApproval(null);
                    setActionError(null);
                    setProviderId(item.id);
                  }}
                >
                  {item.name}
                </Button>
              );
            })}
          </div>
        </section>
      ) : null}

      {provider ? (
        <Card className="motion-enter mt-4">
          <CardContent className="flex flex-wrap items-center gap-3">
            <Avatar>
              <AvatarFallback>{initials(provider.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{provider.name}</p>
                {provider.verified ? (
                  <Badge variant="secondary">Verified</Badge>
                ) : (
                  <Badge variant="outline">Not yet verified</Badge>
                )}
                <Badge variant="outline">Demo creator</Badge>
                {provider.status !== "active" ? (
                  <Badge variant="outline">
                    {provider.status === "paused" ? "Paused" : "Left"}
                  </Badge>
                ) : null}
              </div>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPinIcon className="size-3" aria-hidden />
                {provider.location} · {provider.niches.join(", ")} ·{" "}
                {provider.platforms.join(", ")}
              </p>
            </div>
            <p className="font-mono text-sm">
              {formatMoney(provider.rate.amount, provider.rate.currency)} per
              job
            </p>
          </CardContent>
        </Card>
      ) : null}

      {actionError ? (
        <Alert variant="destructive" className="mt-4">
          <AlertCircleIcon aria-hidden />
          <AlertTitle>We couldn&apos;t do that</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      ) : null}

      {approval ? (
        <Card
          className="motion-enter mt-4 border-primary"
          aria-label="Approval card"
        >
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default">Approval needed</Badge>
              <span className="font-mono text-xs text-muted-foreground">
                {approval.kind === "accept"
                  ? "Job accept"
                  : approval.kind.replaceAll("_", " ")}{" "}
                · expires {formatDate(approval.expiresAt)}
              </span>
            </div>
            <CardTitle className="mt-2 text-base">{approval.what}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {approval.why ? (
              <p className="text-sm text-muted-foreground">{approval.why}</p>
            ) : null}
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {approval.amount ? (
                <span className="font-medium">
                  You get{" "}
                  {formatMoney(
                    approval.amount.amount,
                    approval.amount.currency,
                  )}
                </span>
              ) : null}
              {approval.costCredits !== undefined ? (
                <span className="font-mono text-xs text-muted-foreground">
                  {approval.costCredits} credits
                </span>
              ) : null}
            </div>
            {approval.ifDeclined ? (
              <p className="text-xs text-muted-foreground">
                If declined: {approval.ifDeclined}
              </p>
            ) : null}
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldCheckIcon
                className="mt-0.5 size-3.5 shrink-0"
                aria-hidden
              />
              Approving consumes this approval once. Accepting again is refused.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className="rounded-full"
                disabled={confirming}
                onClick={() => void confirmAccept()}
              >
                <CheckIcon aria-hidden />
                {confirming ? "Accepting..." : "Accept job"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                disabled={confirming}
                onClick={() => setApproval(null)}
              >
                Keep the job
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {phase === "error" ? (
        <Alert variant="destructive" className="mt-4">
          <AlertCircleIcon aria-hidden />
          <AlertTitle>We couldn&apos;t load your jobs</AlertTitle>
          <AlertDescription>
            <p>{error ?? "Try again in a moment."}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 rounded-full"
              onClick={refresh}
            >
              <RotateCcwIcon aria-hidden />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {phase === "done" && jobs.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-border py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
            <BriefcaseIcon
              className="size-5 text-muted-foreground"
              aria-hidden
            />
          </div>
          <h2 className="text-base font-medium">No jobs offered yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Cafés near you book when they need a creator. When the owner matches
            a task to you, the offer lands here.
          </p>
        </div>
      ) : null}

      {offered.length > 0 ? (
        <section aria-label="Offered jobs" className="mt-6">
          <h2 className="text-lg font-medium">
            Offered{" "}
            <span className="text-sm font-normal text-muted-foreground">
              {offered.length}
            </span>
          </h2>
          <ul className="mt-3 space-y-4">
            {offered.map((job) => (
              <li key={job.id}>
                <Card>
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <CardTitle className="text-base">
                          {job.task.title}
                        </CardTitle>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {job.spaceName}
                          {job.spaceLocation ? ` · ${job.spaceLocation}` : ""}
                        </p>
                      </div>
                      <Badge>{JOB_STATUS_LABEL[job.status]}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      {provider ? (
                        <span className="font-medium">
                          You get{" "}
                          {formatMoney(
                            provider.rate.amount,
                            provider.rate.currency,
                          )}
                        </span>
                      ) : null}
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <CalendarClockIcon className="size-3.5" aria-hidden />
                        Due {dueLabel(job.task)}
                      </span>
                      {job.task.estimatedCredits !== undefined ? (
                        <span className="font-mono text-xs text-muted-foreground">
                          {job.task.estimatedCredits} credits
                        </span>
                      ) : null}
                    </div>

                    <div className="rounded-xl border border-border p-3">
                      <p className="label text-muted-foreground">Brief</p>
                      <p className="mt-1 text-sm">
                        {job.task.brief ??
                          "The café has not added a brief yet."}
                      </p>
                      {job.playbookTitle ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Playbook: {job.playbookTitle}
                        </p>
                      ) : null}
                    </div>

                    <div>
                      <p className="label text-muted-foreground">
                        Why you were matched
                      </p>
                      <ul className="mt-1 space-y-1 text-sm">
                        {job.fitReasons.map((reason) => (
                          <li key={reason} className="flex items-start gap-1.5">
                            <CheckIcon
                              className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                              aria-hidden
                            />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Suggested angle: {job.suggestedAngle}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        className="flex-1 rounded-full sm:flex-none"
                        disabled={busy === job.id}
                        onClick={() => void accept(job)}
                      >
                        {busy === job.id
                          ? "Opening approval..."
                          : provider
                            ? `Accept, you get ${formatMoney(provider.rate.amount, provider.rate.currency)}`
                            : "Accept"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1 rounded-full sm:flex-none"
                        disabled={busy === job.id}
                        onClick={() => void decline(job)}
                      >
                        Decline
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Not for you? Declining doesn&apos;t affect your rating. We
                      tell the café kindly and offer the job to someone else.
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {accepted.length > 0 ? (
        <section aria-label="Accepted jobs" className="mt-6">
          <h2 className="text-lg font-medium">
            Accepted{" "}
            <span className="text-sm font-normal text-muted-foreground">
              {accepted.length}
            </span>
          </h2>
          <ul className="mt-3 space-y-3">
            {accepted.map((job) => (
              <li key={job.id}>
                <Card>
                  <CardContent className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-medium">{job.task.title}</p>
                      <Badge variant="secondary">Accepted</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {job.spaceName}
                      {job.spaceLocation ? ` · ${job.spaceLocation}` : ""} · due{" "}
                      {dueLabel(job.task)}
                    </p>
                    {job.task.brief ? (
                      <p className="line-clamp-2 text-sm">{job.task.brief}</p>
                    ) : null}
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CheckIcon className="size-3.5" aria-hidden />
                      Approval consumed once. The café sees you as the creator.
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {declined.length > 0 ? (
        <section aria-label="Declined jobs" className="mt-6">
          <h2 className="text-lg font-medium">
            Declined{" "}
            <span className="text-sm font-normal text-muted-foreground">
              {declined.length}
            </span>
          </h2>
          <ul className="mt-3 space-y-3">
            {declined.map((job) => (
              <li key={job.id}>
                <Card>
                  <CardContent className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium">{job.task.title}</p>
                      <p className="text-xs text-muted-foreground">
                        We told {job.spaceName} kindly. The job stays offered to
                        other creators.
                      </p>
                    </div>
                    <Badge variant="destructive">Declined</Badge>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
