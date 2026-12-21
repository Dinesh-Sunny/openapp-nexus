// Display helpers for Opportunities: value, deadline and days left.
import type { Schema } from "@/lib/api/index.ts";
import { formatMoney as formatMoneyBase } from "../../../lib/money.ts";

export function formatMoney(money: Schema<"Money"> | undefined): string {
  return formatMoneyBase(money, { compact: true });
}

const DAY_MS = 86_400_000;

/** Whole days from `now` until `deadline`; negative once it has passed. */
export function daysLeft(deadline: string, now: Date = new Date()): number {
  return Math.ceil((new Date(deadline).getTime() - now.getTime()) / DAY_MS);
}

export function closesLabel(
  deadline: string | undefined,
  now: Date = new Date(),
): string {
  if (!deadline) return "Always open";
  const days = daysLeft(deadline, now);
  if (days < 0) return "Closed";
  if (days === 0) return "Closes today";
  return days === 1 ? "1 day left" : `${days} days left`;
}
