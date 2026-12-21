"use client";

// Growth score result (Win · Discover): the score against peers, what we found
// and the recommended playbooks, each leading into Pick.
import { ArrowLeftIcon, ArrowRightIcon, SearchCheckIcon } from "lucide-react";
import Link from "next/link";
import { StageBar } from "@/components/shell/StageBar";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { BAND_WORDS, scoreBand } from "../lib/score.ts";
import { ScoreRing } from "./ScoreRing.tsx";

type Finding = Schema<"Finding">;

function Findings({ findings }: { findings: Finding[] }) {
  if (findings.length === 0) {
    return (
      <EmptyState
        icon={<SearchCheckIcon className="size-6" />}
        title="Nothing urgent found"
        description="We did not spot gaps worth fixing right now."
      />
    );
  }
  return (
    <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
      {findings.map((finding) => (
        <li key={finding.id} className="flex flex-col gap-1 p-4">
          <p className="text-sm font-medium">{finding.what}</p>
          <p className="text-ui text-muted-foreground">{finding.evidence}</p>
          <p className="text-xs text-muted-foreground">
            Source: {finding.source}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Recommendation({ finding }: { finding: Finding }) {
  const templateId = finding.recommendedTemplateIds[0];
  const template = useApi(
    () =>
      templateId
        ? client.GET("/playbook-templates/{templateId}", {
            params: { path: { templateId } },
          })
        : Promise.resolve({ data: null }),
    [templateId],
    "We could not load this playbook.",
  );
  if (!templateId) return null;
  if (template.phase === "loading")
    return <ListSkeleton rows={1} label="Loading playbook" />;
  if (template.phase === "error" || !template.data) return null;
  const playbook = template.data;
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
      <Badge variant="secondary" className="self-start">
        Playbook
      </Badge>
      <p className="text-base font-medium">{playbook.title}</p>
      <p className="text-ui text-muted-foreground">Fixes: {finding.what}</p>
      {playbook.result ? <p className="text-ui">{playbook.result}</p> : null}
      {finding.opportunityId ? (
        <Button
          size="sm"
          className="self-start rounded-full"
          nativeButton={false}
          render={<Link href={`/opportunities/${finding.opportunityId}`} />}
        >
          Go for this
          <ArrowRightIcon aria-hidden />
        </Button>
      ) : null}
    </li>
  );
}

function Body({ audit }: { audit: Schema<"Audit"> }) {
  const findings = useApi(
    () => client.GET("/findings", { params: { query: { auditId: audit.id } } }),
    [audit.id],
    "We could not load what we found.",
  );
  const items = findings.phase === "done" ? (findings.data.items ?? []) : [];
  const recommended = items.filter(
    (finding) => finding.recommendedTemplateIds.length > 0,
  );
  return (
    <>
      <header className="flex flex-col items-start gap-6 rounded-2xl border border-border bg-card p-6 @2xl:flex-row @2xl:items-center">
        <ScoreRing score={audit.growthScore} />
        <div className="flex flex-col gap-2">
          <Badge variant="secondary" className="self-start">
            Growth score
          </Badge>
          <h1 className="text-2xl font-semibold tracking-tight break-all">
            {audit.url}
          </h1>
          <p className="text-sm text-muted-foreground">
            {BAND_WORDS[scoreBand(audit.growthScore, audit.peerAverage)]}{" "}
            (average {audit.peerAverage})
          </p>
        </div>
      </header>
      {findings.phase === "loading" ? (
        <ListSkeleton rows={3} label="Loading findings" />
      ) : null}
      {findings.phase === "error" ? (
        <ErrorState message={findings.message} onRetry={findings.retry} />
      ) : null}
      {findings.phase === "done" ? (
        <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-main-aside">
          <section
            aria-labelledby="what-we-found"
            className="flex flex-col gap-3"
          >
            <h2 id="what-we-found" className="text-base font-medium">
              What we found
            </h2>
            <Findings findings={items} />
          </section>
          {recommended.length > 0 ? (
            <section
              aria-labelledby="recommended"
              className="flex flex-col gap-3"
            >
              <h2 id="recommended" className="text-base font-medium">
                Recommended for you
              </h2>
              <ul className="motion-stagger flex flex-col gap-3">
                {recommended.map((finding) => (
                  <Recommendation key={finding.id} finding={finding} />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Based on: {audit.sources.join(", ") || "your link"}.
      </p>
    </>
  );
}

export function AuditResult({ auditId }: { auditId: string }) {
  const audit = useApi(
    () => client.GET("/audits/{auditId}", { params: { path: { auditId } } }),
    [auditId],
    "We could not load this score.",
  );
  return (
    <div className="motion-stagger mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10 @3xl:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          nativeButton={false}
          render={<Link href="/business" />}
        >
          <ArrowLeftIcon aria-hidden />
          For my business
        </Button>
        <StageBar mode="win" current={0} />
      </div>
      {audit.phase === "loading" ? (
        <ListSkeleton rows={2} label="Loading score" />
      ) : null}
      {audit.phase === "error" && audit.status === 404 ? (
        <EmptyState
          title="This score is not here"
          action={
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/business" />}
            >
              Score a link
            </Button>
          }
        />
      ) : null}
      {audit.phase === "error" && audit.status !== 404 ? (
        <ErrorState message={audit.message} onRetry={audit.retry} />
      ) : null}
      {audit.phase === "done" ? <Body audit={audit.data} /> : null}
    </div>
  );
}
