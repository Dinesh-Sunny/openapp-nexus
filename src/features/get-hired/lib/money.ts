// Money in Get hired is shown exactly (people are paid to the penny).
import type { Schema } from "@/lib/api/index.ts";
import { formatMoney } from "../../../lib/money.ts";

export function formatPay(money: Schema<"Money">): string {
  return formatMoney(money);
}

/** Sum of amounts in one currency; null when currencies are mixed or empty. */
export function total(
  items: readonly Schema<"Money">[],
): Schema<"Money"> | null {
  const first = items[0];
  if (!first || items.some((item) => item.currency !== first.currency))
    return null;
  return {
    amount: items.reduce((sum, item) => sum + item.amount, 0),
    currency: first.currency,
  };
}
