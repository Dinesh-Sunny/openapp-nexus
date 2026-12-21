// Contract Money amounts are minor units (pence, cents). Every screen formats
// money through here so major/minor never gets mixed up.
import type { Schema } from "@/lib/api/index.ts";

export function toMajor(money: Schema<"Money">): number {
  return money.amount / 100;
}

export function formatMoney(
  money: Schema<"Money"> | undefined,
  { compact = false }: { compact?: boolean } = {},
): string {
  if (!money) return "-";
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: money.currency,
    ...(compact
      ? {
          notation: "compact",
          minimumFractionDigits: 0,
          maximumFractionDigits: 1,
        }
      : {}),
  }).format(toMajor(money));
}
