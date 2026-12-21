"use client";

// Earnings: what has been paid to you and what is on the way.
import { WalletIcon } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page/PageHeader";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { formatPay, total } from "../lib/money.ts";
import { useMarket } from "../lib/use-market.ts";
import { SampleNote } from "./Bits.tsx";

const STATUS_LABEL = {
  pending: "On the way",
  sent: "Paid",
  failed: "Failed",
} as const satisfies Record<Schema<"Payout">["status"], string>;

export function Earnings() {
  const pays = useMarket(
    () =>
      client.GET("/payouts", { params: { query: { providerId: "prv_you" } } }),
    [],
    "We could not load your earnings.",
  );
  const items = pays.phase === "done" ? (pays.data.items ?? []) : [];
  const paid = total(
    items.filter((p) => p.status === "sent").map((p) => p.amount),
  );
  const coming = total(
    items.filter((p) => p.status === "pending").map((p) => p.amount),
  );
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      <PageHeader
        title="Earnings"
        description="Paid to your verified account after the business approves your work."
      />
      <SampleNote />
      <dl className="grid grid-cols-2 divide-x divide-border rounded-2xl border border-border">
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <dt className="text-xs text-muted-foreground">Paid to you</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            {paid ? formatPay(paid) : "£0.00"}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5 px-4 py-3">
          <dt className="text-xs text-muted-foreground">On the way</dt>
          <dd className="text-2xl font-semibold tabular-nums">
            {coming ? formatPay(coming) : "£0.00"}
          </dd>
        </div>
      </dl>
      {pays.phase === "loading" ? (
        <TableSkeleton
          header={false}
          rows={4}
          rowClassName="h-20"
          className="rounded-2xl"
          label="Loading earnings"
        />
      ) : null}
      {pays.phase === "error" ? (
        <ErrorState message={pays.message} onRetry={pays.reload} />
      ) : null}
      {pays.phase === "done" ? (
        items.length ? (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {items.map((p) => (
              <li
                key={p.id}
                className="flex min-h-14 items-center gap-3 px-4 py-3"
              >
                <WalletIcon
                  className="size-4 text-muted-foreground"
                  aria-hidden
                />
                <span className="flex-1 text-sm">
                  {new Date(p.sentAt ?? p.createdAt).toLocaleDateString(
                    "en-GB",
                    {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    },
                  )}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs",
                    p.status === "sent"
                      ? "bg-primary/10 text-primary"
                      : p.status === "failed"
                        ? "bg-destructive/10 text-destructive"
                        : "bg-muted",
                  )}
                >
                  {STATUS_LABEL[p.status]}
                </span>
                <span className="w-24 text-right font-semibold tabular-nums">
                  {formatPay(p.amount)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<WalletIcon className="size-6" />}
            title="No earnings yet"
            description="Finish a job and it shows here."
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
        )
      ) : null}
    </div>
  );
}
