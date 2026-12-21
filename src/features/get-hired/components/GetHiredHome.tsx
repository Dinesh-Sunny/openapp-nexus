"use client";

// Get hired home: where you stand (open jobs, applications, unread
// messages, earnings), offers waiting for your answer, jobs for you and
// people you could hire. Every number links to its list.
import { ArrowRightIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/page/PageHeader";
import { TableSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { client } from "@/lib/api/client";
import { formatPay, total } from "../lib/money.ts";
import { useMarket } from "../lib/use-market.ts";
import { Initials, Rating, SampleNote } from "./Bits.tsx";
import { JobList } from "./JobRow.tsx";

function Stat({
  href,
  value,
  label,
}: {
  href: string;
  value: string;
  label: string;
}) {
  return (
    <Link
      href={href as Route}
      className="flex min-h-20 flex-col justify-center gap-0.5 px-4 py-3 motion-colors hover:bg-muted/40 focus-ring"
    >
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </Link>
  );
}

function SectionHead({
  title,
  href,
  more,
}: {
  title: string;
  href: string;
  more: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      <Button
        variant="ghost"
        className="h-11"
        nativeButton={false}
        render={<Link href={href as Route} />}
      >
        {more}
        <ArrowRightIcon aria-hidden />
      </Button>
    </div>
  );
}

export function GetHiredHome() {
  const jobs = useMarket(
    () => client.GET("/jobs"),
    [],
    "We could not load jobs.",
  );
  const convs = useMarket(
    () => client.GET("/conversations"),
    [],
    "We could not load messages.",
  );
  const offers = useMarket(
    () => client.GET("/hire-offers"),
    [],
    "We could not load offers.",
  );
  const pays = useMarket(
    () =>
      client.GET("/payouts", { params: { query: { providerId: "prv_you" } } }),
    [],
    "We could not load earnings.",
  );
  const people = useMarket(
    () => client.GET("/talent", { params: { query: {} } }),
    [],
    "We could not load people.",
  );

  const allJobs = jobs.phase === "done" ? (jobs.data.items ?? []) : [];
  const open = allJobs.filter((j) => j.status === "open");
  const mine = allJobs.filter((j) => j.status !== "open");
  const unread =
    convs.phase === "done"
      ? (convs.data.items ?? []).reduce((n, c) => n + c.unread, 0)
      : 0;
  const waiting =
    offers.phase === "done"
      ? (offers.data.items ?? []).filter(
          (o) => o.direction === "received" && o.status === "sent",
        )
      : [];
  const paid =
    pays.phase === "done"
      ? total(
          (pays.data.items ?? [])
            .filter((p) => p.status === "sent")
            .map((p) => p.amount),
        )
      : null;
  const talent = people.phase === "done" ? (people.data.items ?? []) : [];

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 @3xl:px-8">
      <PageHeader
        title="Get hired"
        description="Paid work from real businesses, and people you can hire. You keep 100% of your price."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              className="h-11"
              nativeButton={false}
              render={<Link href="/get-hired/profile" />}
            >
              Your hire profile
            </Button>
            <Button
              className="h-11"
              nativeButton={false}
              render={<Link href="/get-hired/post" />}
            >
              Post a job
            </Button>
          </div>
        }
      />
      <SampleNote />
      <div className="grid grid-cols-2 divide-border overflow-hidden rounded-2xl border border-border @xl:grid-cols-4 @xl:divide-x">
        <Stat
          href="/get-hired/jobs"
          value={String(open.length)}
          label="open jobs"
        />
        <Stat href="/jobs" value={String(mine.length)} label="your jobs" />
        <Stat
          href="/get-hired/messages"
          value={String(unread)}
          label="unread messages"
        />
        <Stat
          href="/get-hired/earnings"
          value={paid ? formatPay(paid) : "£0"}
          label="paid to you"
        />
      </div>

      {waiting.length ? (
        <section className="flex flex-col gap-3" aria-label="Offers for you">
          <SectionHead
            title="Offers waiting for you"
            href="/get-hired/messages"
            more="Messages"
          />
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {waiting.map((o) => (
              <li
                key={o.id}
                className="relative flex items-center gap-3 px-4 py-3"
              >
                <Initials name={o.counterpartName ?? "?"} square />
                <span className="flex min-w-0 flex-1 flex-col">
                  <Link
                    href={`/get-hired/messages/${o.conversationId}`}
                    className="truncate font-medium after:absolute after:inset-0 focus-ring"
                  >
                    {o.title}
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {o.counterpartName} · answer in Messages
                  </span>
                </span>
                <span className="font-semibold tabular-nums">
                  {formatPay(o.price)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="flex flex-col gap-3" aria-label="Jobs for you">
        <SectionHead
          title="Jobs for you"
          href="/get-hired/jobs"
          more="All jobs"
        />
        {jobs.phase === "loading" ? (
          <TableSkeleton
            header={false}
            rows={4}
            rowClassName="h-20"
            className="rounded-2xl"
            label="Loading jobs"
          />
        ) : null}
        {open.length ? <JobList jobs={open.slice(0, 4)} /> : null}
      </section>

      <section className="flex flex-col gap-3" aria-label="People to hire">
        <SectionHead
          title="Hire people"
          href="/get-hired/people"
          more="All people"
        />
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {talent.slice(0, 3).map((t) => (
            <li
              key={t.id}
              className="relative flex items-center gap-3 px-4 py-3 motion-colors hover:bg-muted/40"
            >
              <Initials name={t.name} />
              <span className="flex min-w-0 flex-1 flex-col">
                <Link
                  href={`/get-hired/people/${t.id}`}
                  className="truncate font-medium after:absolute after:inset-0 focus-ring"
                >
                  {t.name}
                </Link>
                <span className="truncate text-xs text-muted-foreground">
                  {t.headline}
                </span>
              </span>
              <Rating rating={t.rating} reviews={t.reviews} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
