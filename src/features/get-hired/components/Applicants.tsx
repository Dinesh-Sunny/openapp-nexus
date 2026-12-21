"use client";

// On a job you posted: who applied, their note, and Hire / Turn down. Hiring
// posts a line in your conversation with them.
import { CheckIcon, MessageCircleIcon, UsersIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { client } from "@/lib/api/client";
import { marketChanged, useMarket } from "../lib/use-market.ts";
import { Initials } from "./Bits.tsx";

const STATUS = {
  applied: "Applied",
  accepted: "Hired",
  declined: "Not picked",
};

export function Applicants({ jobId }: { jobId: string }) {
  const apps = useMarket(
    () =>
      client.GET("/jobs/{jobId}/applications", { params: { path: { jobId } } }),
    [jobId],
    "We could not load applicants.",
    10000,
  );
  const [busy, setBusy] = useState<string | null>(null);
  const respond = async (id: string, decision: "accept" | "decline") => {
    setBusy(id);
    await client.POST("/jobs/{jobId}/applications/{applicationId}/respond", {
      params: {
        path: { jobId, applicationId: id },
        header: { "Idempotency-Key": crypto.randomUUID() },
      },
      body: { decision },
    });
    setBusy(null);
    marketChanged();
  };
  if (apps.phase === "loading")
    return (
      <TableSkeleton
        header={false}
        rows={4}
        rowClassName="h-20"
        className="rounded-2xl"
        label="Loading applicants"
      />
    );
  if (apps.phase === "error")
    return <ErrorState message={apps.message} onRetry={apps.reload} />;
  const items = apps.data.items ?? [];
  return (
    <section aria-labelledby="apps-h" className="flex flex-col gap-3">
      <h2 id="apps-h" className="text-lg font-semibold">
        Applicants{" "}
        <span className="text-muted-foreground tabular-nums">
          {items.length}
        </span>
      </h2>
      {items.length === 0 ? (
        <EmptyState
          icon={<UsersIcon className="size-6" />}
          title="No applicants yet"
          description="When people apply, they show up here with their note."
        />
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {items.map((a) => (
            <li key={a.id} className="flex flex-col gap-2 px-4 py-4">
              <div className="flex items-center gap-3">
                <Initials name={a.applicantName} size="sm" />
                <div className="flex min-w-0 flex-1 flex-col">
                  {a.talentId ? (
                    <Link
                      href={`/get-hired/people/${a.talentId}`}
                      className="font-medium hover:underline"
                    >
                      {a.applicantName}
                    </Link>
                  ) : (
                    <span className="font-medium">{a.applicantName}</span>
                  )}
                  {a.applicantHeadline ? (
                    <span className="truncate text-xs text-muted-foreground">
                      {a.applicantHeadline}
                    </span>
                  ) : null}
                </div>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                  {STATUS[a.status]}
                </span>
              </div>
              {a.note ? <p className="text-sm">"{a.note}"</p> : null}
              <div className="flex flex-wrap gap-2">
                {a.status === "applied" ? (
                  <>
                    <Button
                      className="h-11"
                      disabled={busy === a.id}
                      onClick={() => respond(a.id, "accept")}
                    >
                      <CheckIcon aria-hidden />
                      Hire
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11"
                      disabled={busy === a.id}
                      onClick={() => respond(a.id, "decline")}
                    >
                      <XIcon aria-hidden />
                      Turn down
                    </Button>
                  </>
                ) : null}
                {a.conversationId ? (
                  <Button
                    variant="ghost"
                    className="h-11"
                    nativeButton={false}
                    render={
                      <Link href={`/get-hired/messages/${a.conversationId}`} />
                    }
                  >
                    <MessageCircleIcon aria-hidden />
                    Message
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
