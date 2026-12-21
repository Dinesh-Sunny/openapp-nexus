"use client";
// Earnings for an earning-stream Goal (note 134): what the platform paid you,
// entered by you until the account is connected, set against what the agents
// cost in credits. Kept in this browser; nothing here moves money.
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Entry = { id: string; pence: number; on: string; note: string };

/** What one credit is worth to you, at the top-up price (250 for £10). */
const CREDIT_PENCE = 4;

function keyFor(goalId: string) {
  return `openapp:earnings:${goalId}`;
}

function load(goalId: string): Entry[] {
  try {
    const raw = window.localStorage.getItem(keyFor(goalId));
    return raw ? (JSON.parse(raw) as Entry[]) : [];
  } catch {
    return [];
  }
}

const gbp = (pence: number) =>
  (pence / 100).toLocaleString("en-GB", {
    style: "currency",
    currency: "GBP",
  });

export function EarningsCard({
  goalId,
  platform,
  creditsUsed,
}: {
  goalId: string;
  platform: string;
  creditsUsed: number;
}) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  useEffect(() => setEntries(load(goalId)), [goalId]);
  const save = (next: Entry[]) => {
    setEntries(next);
    try {
      window.localStorage.setItem(keyFor(goalId), JSON.stringify(next));
    } catch {
      // Storage blocked: kept for this visit only.
    }
  };
  const earned = entries.reduce((sum, e) => sum + e.pence, 0);
  const cost = creditsUsed * CREDIT_PENCE;
  const net = earned - cost;
  return (
    <section
      aria-labelledby="earnings-h"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
    >
      <div>
        <h2 id="earnings-h" className="font-semibold">
          Earnings from {platform}
        </h2>
        <p className="text-sm text-muted-foreground">
          Add each payout as it lands. Connecting the account to fill this in
          for you is coming.
        </p>
      </div>
      <dl className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border">
        {[
          ["Earned", gbp(earned)],
          ["Agents cost", gbp(cost)],
          [net >= 0 ? "Ahead by" : "Behind by", gbp(Math.abs(net))],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-0.5 px-4 py-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const pounds = Number(amount);
          if (!Number.isFinite(pounds) || pounds <= 0) return;
          save([
            {
              id: crypto.randomUUID(),
              pence: Math.round(pounds * 100),
              on: new Date().toISOString().slice(0, 10),
              note: note.trim().slice(0, 80),
            },
            ...entries,
          ]);
          setAmount("");
          setNote("");
        }}
      >
        <label
          className="flex w-32 flex-col gap-1 text-sm"
          htmlFor="earn-amount"
        >
          Amount (£)
          <Input
            id="earn-amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="h-11"
            placeholder="0.00"
          />
        </label>
        <label
          className="flex min-w-40 flex-1 flex-col gap-1 text-sm"
          htmlFor="earn-note"
        >
          Note
          <Input
            id="earn-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="h-11"
            placeholder="e.g. payout for 1-14 Dec"
          />
        </label>
        <Button type="submit" className="h-11">
          <PlusIcon aria-hidden />
          Add payout
        </Button>
      </form>
      {entries.length ? (
        <ul className="divide-y divide-border text-sm">
          {entries.map((e) => (
            <li key={e.id} className="flex min-h-11 items-center gap-3">
              <span className="w-24 text-muted-foreground tabular-nums">
                {e.on}
              </span>
              <span className="flex-1 truncate">{e.note || "Payout"}</span>
              <span className="font-medium tabular-nums">{gbp(e.pence)}</span>
              <Button
                variant="ghost"
                size="icon"
                className="size-11"
                aria-label={`Remove ${gbp(e.pence)} payout`}
                onClick={() => save(entries.filter((x) => x.id !== e.id))}
              >
                <Trash2Icon aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
