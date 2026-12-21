"use client";

// Hire people: a directory of people you can hire, and each person's
// profile with Message and Send offer. Offers and messages land in Messages.
import {
  BriefcaseIcon,
  ClockIcon,
  MapPinIcon,
  MessageCircleIcon,
  SearchIcon,
  SendIcon,
  UsersIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import {
  DetailSkeleton,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from "@/components/states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { formatPay } from "../lib/money.ts";
import { marketChanged, useMarket } from "../lib/use-market.ts";
import { Chips, Initials, Rating, SampleNote } from "./Bits.tsx";

type Talent = Schema<"Talent">;
const UNIT = { hour: "/hr", day: "/day", project: "/project" };

function rateText(t: Talent) {
  return t.rate
    ? `${formatPay(t.rate)}${t.rateUnit ? UNIT[t.rateUnit] : ""}`
    : "Ask";
}

async function chatWith(talentId: string): Promise<string | null> {
  const { data } = await client.POST("/conversations", {
    params: { header: { "Idempotency-Key": crypto.randomUUID() } },
    body: { talentId },
  });
  return data?.id ?? null;
}

function TalentRow({ t }: { t: Talent }) {
  const router = useRouter();
  return (
    <li className="relative flex items-start gap-3 px-4 py-4 motion-colors hover:bg-muted/40">
      <Initials name={t.name} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-2">
          <Link
            href={`/get-hired/people/${t.id}`}
            className="font-medium after:absolute after:inset-0 focus-ring"
          >
            {t.name}
          </Link>
          {t.available ? (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
              Available
            </span>
          ) : (
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              Busy
            </span>
          )}
        </span>
        <span className="text-sm">{t.headline}</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <Rating rating={t.rating} reviews={t.reviews} />
          {t.location ? (
            <span className="inline-flex items-center gap-1">
              <MapPinIcon className="size-3" aria-hidden />
              {t.location}
            </span>
          ) : null}
          {t.jobsDone !== undefined ? (
            <span>{t.jobsDone} jobs done</span>
          ) : null}
        </span>
        <Chips items={t.skills} />
      </div>
      <div className="relative z-10 flex shrink-0 flex-col items-end gap-2">
        <span className="font-semibold tabular-nums">{rateText(t)}</span>
        <Button
          variant="outline"
          size="sm"
          className="h-11"
          onClick={async () => {
            const id = await chatWith(t.id);
            if (id) router.push(`/get-hired/messages/${id}`);
          }}
        >
          <MessageCircleIcon aria-hidden />
          Message
        </Button>
      </div>
    </li>
  );
}

export function PeoplePage() {
  const [q, setQ] = useState("");
  const people = useMarket(
    () => client.GET("/talent", { params: { query: q ? { q } : {} } }),
    [q],
    "We could not load people.",
  );
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      <PageHeader
        title="Hire people"
        count={
          people.phase === "done" ? (people.data.items ?? []).length : undefined
        }
        description="Real, verified people with clear rates. Message first, then send an offer. You pay only after you approve the work."
        actions={
          <Button
            variant="outline"
            className="h-11"
            nativeButton={false}
            render={<Link href="/get-hired/profile" />}
          >
            Your hire profile
          </Button>
        }
      />
      <SampleNote />
      <label className="relative" htmlFor="people-search">
        <span className="sr-only">Search people</span>
        <SearchIcon
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          id="people-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by skill, name or city"
          className="h-11 pl-9"
        />
      </label>
      {people.phase === "loading" ? (
        <TableSkeleton
          header={false}
          rows={4}
          rowClassName="h-20"
          className="rounded-2xl"
          label="Loading people"
        />
      ) : null}
      {people.phase === "error" ? (
        <ErrorState message={people.message} onRetry={people.reload} />
      ) : null}
      {people.phase === "done" ? (
        (people.data.items ?? []).length ? (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {(people.data.items ?? []).map((t) => (
              <TalentRow key={t.id} t={t} />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<UsersIcon className="size-6" />}
            title="Nobody matches"
            description="Try another skill or city."
          />
        )
      ) : null}
    </div>
  );
}

function OfferSheet({
  t,
  open,
  onOpenChange,
}: {
  t: Talent;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [brief, setBrief] = useState("");
  const [price, setPrice] = useState(
    t.rate && t.rateUnit === "project" ? String(t.rate.amount / 100) : "",
  );
  const [due, setDue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pounds = Number(price);
  const fee = Number.isFinite(pounds) ? Math.round(pounds * 10) / 100 : 0;

  const send = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !(pounds > 0)) {
      setError("Add what you need and a price.");
      return;
    }
    setBusy(true);
    setError(null);
    const { data, error: problem } = await client.POST("/hire-offers", {
      params: { header: { "Idempotency-Key": crypto.randomUUID() } },
      body: {
        talentId: t.id,
        title: title.trim(),
        ...(brief.trim() ? { brief: brief.trim() } : {}),
        price: { amount: Math.round(pounds * 100), currency: "GBP" },
        ...(due ? { dueOn: due } : {}),
      },
    });
    setBusy(false);
    if (problem || !data) {
      setError(
        (problem as Problem | undefined)?.detail ?? "We could not send it.",
      );
      return;
    }
    marketChanged();
    onOpenChange(false);
    if (data.conversationId)
      router.push(`/get-hired/messages/${data.conversationId}`);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b border-border">
          <SheetTitle>Send {t.name} an offer</SheetTitle>
          <SheetDescription>
            They accept or decline in Messages. You pay only after you approve
            the work.
          </SheetDescription>
        </SheetHeader>
        <form onSubmit={send} className="flex flex-1 flex-col gap-4 p-4">
          <label
            className="flex flex-col gap-1.5 text-sm font-medium"
            htmlFor="offer-title"
          >
            What you need
            <Input
              id="offer-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Logo and brand kit for my florist"
              className="h-11"
              maxLength={120}
            />
          </label>
          <label
            className="flex flex-col gap-1.5 text-sm font-medium"
            htmlFor="offer-brief"
          >
            Details (optional)
            <Textarea
              id="offer-brief"
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              className="min-h-24"
              maxLength={2000}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label
              className="flex flex-col gap-1.5 text-sm font-medium"
              htmlFor="offer-price"
            >
              Price (£)
              <Input
                id="offer-price"
                inputMode="decimal"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-11"
                placeholder="0"
              />
            </label>
            <label
              className="flex flex-col gap-1.5 text-sm font-medium"
              htmlFor="offer-due"
            >
              Due (optional)
              <Input
                id="offer-due"
                type="date"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                className="h-11"
              />
            </label>
          </div>
          {pounds > 0 ? (
            <dl className="flex flex-col gap-1 rounded-xl bg-muted/60 p-3 text-sm">
              <div className="flex justify-between">
                <dt>{t.name} gets</dt>
                <dd className="tabular-nums">£{pounds.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <dt>Openapp fee (10%)</dt>
                <dd className="tabular-nums">£{fee.toFixed(2)}</dd>
              </div>
              <div className="flex justify-between font-semibold">
                <dt>You pay, incl. VAT</dt>
                <dd className="tabular-nums">£{(pounds + fee).toFixed(2)}</dd>
              </div>
            </dl>
          ) : null}
          {error ? (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <Button type="submit" className="mt-auto h-12" disabled={busy}>
            <SendIcon aria-hidden />
            {busy ? "Sending…" : "Send offer"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function TalentProfile({ talentId }: { talentId: string }) {
  const router = useRouter();
  const [offering, setOffering] = useState(false);
  const person = useMarket(
    () => client.GET("/talent/{talentId}", { params: { path: { talentId } } }),
    [talentId],
    "We could not load this person.",
  );
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      <nav aria-label="Breadcrumb" className="text-sm text-muted-foreground">
        <Link href="/get-hired/people" className="hover:text-foreground">
          Hire people
        </Link>
      </nav>
      {person.phase === "loading" ? (
        <DetailSkeleton label="Loading profile" />
      ) : null}
      {person.phase === "error" ? (
        <ErrorState message={person.message} onRetry={person.reload} />
      ) : null}
      {person.phase === "done"
        ? (() => {
            const t = person.data;
            return (
              <div className="flex flex-col gap-8">
                {t.sample ? <SampleNote /> : null}
                <header className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-start gap-4">
                    <Initials name={t.name} size="lg" />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <h1 className="text-2xl font-semibold tracking-tight">
                        {t.name}
                      </h1>
                      <p className="text-sm">{t.headline}</p>
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <Rating rating={t.rating} reviews={t.reviews} />
                        {t.location ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPinIcon className="size-3" aria-hidden />
                            {t.location}
                          </span>
                        ) : null}
                        {t.responseTime ? (
                          <span className="inline-flex items-center gap-1">
                            <ClockIcon className="size-3" aria-hidden />
                            Replies {t.responseTime}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border">
                    <div className="flex flex-col gap-0.5 px-4 py-3">
                      <dt className="text-xs text-muted-foreground">Rate</dt>
                      <dd className="text-lg font-semibold tabular-nums">
                        {rateText(t)}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 px-4 py-3">
                      <dt className="text-xs text-muted-foreground">
                        Jobs done
                      </dt>
                      <dd className="text-lg font-semibold tabular-nums">
                        {t.jobsDone ?? 0}
                      </dd>
                    </div>
                    <div className="flex flex-col gap-0.5 px-4 py-3">
                      <dt className="text-xs text-muted-foreground">Now</dt>
                      <dd className="text-lg font-semibold">
                        {t.available ? "Available" : "Busy"}
                      </dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap gap-2">
                    <Button className="h-11" onClick={() => setOffering(true)}>
                      <BriefcaseIcon aria-hidden />
                      Send offer
                    </Button>
                    <Button
                      variant="outline"
                      className="h-11"
                      onClick={async () => {
                        const id = await chatWith(t.id);
                        if (id) router.push(`/get-hired/messages/${id}`);
                      }}
                    >
                      <MessageCircleIcon aria-hidden />
                      Message
                    </Button>
                  </div>
                </header>
                {t.bio ? (
                  <section
                    aria-labelledby="t-bio"
                    className="flex flex-col gap-2"
                  >
                    <h2 id="t-bio" className="text-lg font-semibold">
                      About
                    </h2>
                    <p className="text-sm leading-relaxed">{t.bio}</p>
                  </section>
                ) : null}
                <section
                  aria-labelledby="t-skills"
                  className="flex flex-col gap-2"
                >
                  <h2 id="t-skills" className="text-lg font-semibold">
                    Skills
                  </h2>
                  <Chips items={t.skills} max={12} />
                </section>
                {t.portfolio?.length ? (
                  <section
                    aria-labelledby="t-work"
                    className="flex flex-col gap-2"
                  >
                    <h2 id="t-work" className="text-lg font-semibold">
                      Work
                    </h2>
                    <ul className="divide-y divide-border rounded-2xl border border-border">
                      {t.portfolio.map((p) => (
                        <li
                          key={p.title}
                          className="flex flex-col gap-0.5 px-4 py-3"
                        >
                          <span className="font-medium">{p.title}</span>
                          {p.summary ? (
                            <span className="text-sm text-muted-foreground">
                              {p.summary}
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                {t.reviewQuotes?.length ? (
                  <section
                    aria-labelledby="t-rev"
                    className="flex flex-col gap-2"
                  >
                    <h2 id="t-rev" className="text-lg font-semibold">
                      Reviews
                    </h2>
                    <ul className="flex flex-col gap-2">
                      {t.reviewQuotes.map((r) => (
                        <li
                          key={r.text}
                          className="rounded-2xl bg-muted/60 px-4 py-3 text-sm"
                        >
                          "{r.text}"
                          <span className="block pt-1 text-xs text-muted-foreground">
                            {r.by}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
                <OfferSheet t={t} open={offering} onOpenChange={setOffering} />
              </div>
            );
          })()
        : null}
    </div>
  );
}
