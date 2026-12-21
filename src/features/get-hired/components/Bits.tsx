"use client";
// Small shared pieces for Get hired: the Sample label, avatars, skill chips,
// star rating and job status words.
import { StarIcon } from "lucide-react";
import { useEffect, useState } from "react";
import type { Schema } from "@/lib/api/index.ts";
import { resetSampleMarket, signedIn } from "@/lib/api/stubs/resources/market";
import { cn } from "@/lib/utils";
import { initials, MARKET_EVENT, marketChanged } from "../lib/use-market.ts";

export function SampleNote() {
  const [real, setReal] = useState(false);
  useEffect(() => {
    const check = () => setReal(signedIn());
    check();
    window.addEventListener(MARKET_EVENT, check);
    return () => window.removeEventListener(MARKET_EVENT, check);
  }, []);
  if (real) return null;
  return (
    <p className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
      <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground">
        Sample
      </span>
      Sample data so you can try every step. Sign in (bottom left) to use the
      real marketplace: post jobs, publish your profile, message real people.
      <button
        type="button"
        className="ml-auto underline"
        onClick={() => {
          resetSampleMarket();
          marketChanged();
        }}
      >
        Reset sample
      </button>
    </p>
  );
}

export function Initials({
  name,
  size = "md",
  square = false,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  square?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center bg-primary/10 font-semibold text-primary",
        square ? "rounded-xl" : "rounded-full",
        size === "sm" && "size-9 text-xs",
        size === "md" && "size-11 text-sm",
        size === "lg" && "size-16 text-xl",
      )}
    >
      {initials(name)}
    </span>
  );
}

export function Chips({ items, max = 3 }: { items: string[]; max?: number }) {
  if (!items.length) return null;
  const more = items.length - max;
  return (
    <span className="flex flex-wrap gap-1">
      {items.slice(0, max).map((s) => (
        <span key={s} className="rounded-full bg-muted px-2 py-0.5 text-xs">
          {s}
        </span>
      ))}
      {more > 0 ? (
        <span className="px-1 text-xs text-muted-foreground">+{more}</span>
      ) : null}
    </span>
  );
}

export function Rating({
  rating,
  reviews,
}: {
  rating?: number;
  reviews?: number;
}) {
  if (rating === undefined) return null;
  return (
    <span className="inline-flex items-center gap-1 text-xs">
      <StarIcon className="size-3.5 fill-current text-highlight" aria-hidden />
      <span className="font-medium tabular-nums">{rating.toFixed(1)}</span>
      {reviews !== undefined ? (
        <span className="text-muted-foreground">({reviews})</span>
      ) : null}
    </span>
  );
}

export const JOB_STATUS: Record<Schema<"Job">["status"], string> = {
  open: "Open",
  applied: "Applied",
  accepted: "Hired",
  submitted: "Work sent",
  approved: "Approved",
  paid: "Paid",
  declined: "Not picked",
  released: "Released",
  cancelled: "Cancelled",
};

export function StatusPill({ status }: { status: Schema<"Job">["status"] }) {
  if (status === "open") return null;
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-medium",
        status === "accepted" || status === "paid" || status === "approved"
          ? "bg-primary text-primary-foreground"
          : "bg-muted text-foreground",
      )}
    >
      {JOB_STATUS[status]}
    </span>
  );
}
