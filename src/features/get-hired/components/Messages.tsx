"use client";

// Messages: every conversation with a business or a person, and one thread
// with its offers (accept or decline right there) and a reply box.
import {
  ArrowLeftIcon,
  BriefcaseIcon,
  CheckIcon,
  MessageCircleIcon,
  SendIcon,
  XIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import {
  EmptyState,
  ErrorState,
  ListSkeleton,
  TableSkeleton,
} from "@/components/states";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { formatPay } from "../lib/money.ts";
import { ago, marketChanged, useMarket } from "../lib/use-market.ts";
import { Initials, SampleNote } from "./Bits.tsx";

type Offer = Schema<"HireOffer">;

export function MessagesPage() {
  const list = useMarket(
    () => client.GET("/conversations"),
    [],
    "We could not load your messages.",
    5000,
  );
  const items = list.phase === "done" ? (list.data.items ?? []) : [];
  const unread = items.reduce((n, c) => n + c.unread, 0);
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      <PageHeader
        title="Messages"
        count={items.length}
        description={
          unread
            ? `${unread} unread`
            : "Talk to businesses and people you hire."
        }
      />
      <SampleNote />
      {list.phase === "loading" ? (
        <TableSkeleton
          header={false}
          rows={4}
          rowClassName="h-20"
          className="rounded-2xl"
          label="Loading messages"
        />
      ) : null}
      {list.phase === "error" ? (
        <ErrorState message={list.message} onRetry={list.reload} />
      ) : null}
      {list.phase === "done" ? (
        items.length ? (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {items.map((c) => (
              <li
                key={c.id}
                className="relative flex items-center gap-3 px-4 py-3 motion-colors hover:bg-muted/40"
              >
                <Initials name={c.withName} square={Boolean(c.jobId)} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2">
                    <Link
                      href={`/get-hired/messages/${c.id}`}
                      className={cn(
                        "truncate after:absolute after:inset-0 focus-ring",
                        c.unread ? "font-semibold" : "font-medium",
                      )}
                    >
                      {c.withName}
                    </Link>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                      {ago(c.updatedAt)}
                    </span>
                  </span>
                  {c.withHeadline ? (
                    <span className="truncate text-xs text-muted-foreground">
                      {c.withHeadline}
                    </span>
                  ) : null}
                  <span
                    className={cn(
                      "truncate text-sm",
                      c.unread ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {c.lastMessage ?? "No messages yet"}
                  </span>
                </div>
                {c.unread ? (
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground tabular-nums">
                    {c.unread}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<MessageCircleIcon className="size-6" />}
            title="No messages yet"
            description="Message a business from a job, or a person from Hire people."
          />
        )
      ) : null}
    </div>
  );
}

const OFFER_STATUS: Record<Offer["status"], string> = {
  sent: "Waiting for an answer",
  accepted: "Accepted",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

function OfferCard({ offer }: { offer: Offer }) {
  const [busy, setBusy] = useState(false);
  const canAnswer = offer.direction === "received" && offer.status === "sent";
  const respond = async (decision: "accept" | "decline") => {
    setBusy(true);
    await client.POST("/hire-offers/{offerId}/respond", {
      params: {
        path: { offerId: offer.id },
        header: { "Idempotency-Key": crypto.randomUUID() },
      },
      body: { decision },
    });
    setBusy(false);
    marketChanged();
  };
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4">
      <span className="flex items-center gap-2 text-xs text-muted-foreground">
        <BriefcaseIcon className="size-3.5" aria-hidden />
        {offer.direction === "sent" ? "Your offer" : "Offer for you"} ·{" "}
        {OFFER_STATUS[offer.status]}
      </span>
      <span className="font-medium">{offer.title}</span>
      {offer.brief ? (
        <span className="text-sm text-muted-foreground">{offer.brief}</span>
      ) : null}
      <span className="flex flex-wrap gap-x-4 text-sm">
        <span className="font-semibold tabular-nums">
          {formatPay(offer.price)}
        </span>
        {offer.dueOn ? (
          <span className="text-muted-foreground">
            Due{" "}
            {new Date(offer.dueOn).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
            })}
          </span>
        ) : null}
      </span>
      {canAnswer ? (
        <div className="flex gap-2 pt-1">
          <Button
            className="h-11"
            disabled={busy}
            onClick={() => respond("accept")}
          >
            <CheckIcon aria-hidden />
            Accept
          </Button>
          <Button
            variant="outline"
            className="h-11"
            disabled={busy}
            onClick={() => respond("decline")}
          >
            <XIcon aria-hidden />
            Decline
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function ThreadPage({ conversationId }: { conversationId: string }) {
  const thread = useMarket(
    () =>
      client.GET("/conversations/{conversationId}", {
        params: { path: { conversationId } },
      }),
    [conversationId],
    "We could not load this conversation.",
    2000,
  );
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const count = thread.phase === "done" ? thread.data.messages.length : 0;
  useEffect(() => {
    if (count) end.current?.scrollIntoView({ block: "end" });
  }, [count]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const value = text.trim();
    if (!value) return;
    setBusy(true);
    await client.POST("/conversations/{conversationId}/messages", {
      params: {
        path: { conversationId },
        header: { "Idempotency-Key": crypto.randomUUID() },
      },
      body: { text: value },
    });
    setText("");
    setBusy(false);
    marketChanged();
  };

  if (thread.phase === "loading")
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <ListSkeleton
          rows={5}
          label="Loading conversation"
          rowClassName="h-14 w-3/4 rounded-2xl odd:justify-self-end"
        />
      </div>
    );
  if (thread.phase === "error")
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <ErrorState message={thread.message} onRetry={thread.reload} />
      </div>
    );
  const t = thread.data;
  const offers = new Map((t.offers ?? []).map((o) => [o.id, o]));
  const profileHref = t.talentId
    ? `/get-hired/people/${t.talentId}`
    : t.jobId
      ? `/get-hired/jobs/${t.jobId}`
      : null;
  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-3xl flex-col px-4 @3xl:px-8">
      <header className="flex items-center gap-3 border-b border-border py-4">
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          nativeButton={false}
          render={<Link href="/get-hired/messages" aria-label="All messages" />}
        >
          <ArrowLeftIcon aria-hidden />
        </Button>
        <Initials name={t.withName} square={Boolean(t.jobId)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-semibold">{t.withName}</span>
          {t.withHeadline ? (
            <span className="truncate text-xs text-muted-foreground">
              {t.withHeadline}
            </span>
          ) : null}
        </div>
        {profileHref ? (
          <Button
            variant="outline"
            className="h-11"
            nativeButton={false}
            render={<Link href={profileHref as Route} />}
          >
            {t.talentId ? "Profile" : "Job"}
          </Button>
        ) : null}
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-4">
        {t.sample ? <SampleNote /> : null}
        {t.messages.map((m) => {
          const offer = m.offerId ? offers.get(m.offerId) : undefined;
          if (m.from === "system")
            return (
              <p
                key={m.id}
                className="self-center rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground"
              >
                {m.text}
              </p>
            );
          const mine = m.from === "you";
          return (
            <div
              key={m.id}
              className={cn(
                "flex max-w-md flex-col gap-1",
                mine ? "self-end items-end" : "self-start items-start",
              )}
            >
              <p
                className={cn(
                  "rounded-2xl px-4 py-2 text-sm whitespace-pre-line",
                  mine
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground",
                )}
              >
                {m.text}
              </p>
              {offer ? <OfferCard offer={offer} /> : null}
              <span className="text-xs text-muted-foreground">
                {ago(m.createdAt)}
              </span>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      <form
        onSubmit={send}
        className="flex items-end gap-2 border-t border-border py-3"
      >
        <label htmlFor="reply" className="sr-only">
          Write a message
        </label>
        <Textarea
          id="reply"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder="Write a message"
          className="max-h-40 min-h-11 flex-1"
          maxLength={2000}
        />
        <Button
          type="submit"
          size="icon"
          className="size-11"
          disabled={busy || !text.trim()}
          aria-label="Send"
        >
          <SendIcon aria-hidden />
        </Button>
      </form>
    </div>
  );
}
