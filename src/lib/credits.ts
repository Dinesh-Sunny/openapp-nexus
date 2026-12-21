// Credits: one ledger row per change, balance = sum of rows that have not
// expired. Grants are idempotent by (kind, refId), so a webhook or a hook that
// runs twice never adds credits twice.
import { randomUUID } from "node:crypto";
import { and, desc, eq, gt, gte, isNull, lt, or, sql } from "drizzle-orm";
import type { Db } from "../db/index.ts";
import { type CreditKind, creditEntries } from "../db/schema/billing.ts";

/** Credits a new account starts with (decided 20 Dec 2026). */
export const SIGNUP_CREDITS = 1000;
/** Credits a guest (trying Openapp before signing in) starts with. */
export const GUEST_CREDITS = 100;

/** Monthly plan credits and prices (decided 18 Dec 2026). */
export const PLANS = {
  free: { name: "Free", monthlyCredits: 50, pricePence: 0, yearlyPence: 0 },
  grow: {
    name: "Grow",
    monthlyCredits: 600,
    pricePence: 2900,
    yearlyPence: 29000,
  },
  pro: {
    name: "Pro",
    monthlyCredits: 2000,
    pricePence: 7900,
    yearlyPence: 79000,
  },
} as const;
export type PlanId = keyof typeof PLANS;

/** Top-up packs: never expire. */
export const TOP_UPS = {
  t250: { credits: 250, pricePence: 1000 },
  t600: { credits: 600, pricePence: 2000 },
} as const;
export type TopUpId = keyof typeof TOP_UPS;

export async function grantCredits(
  db: Db,
  entry: {
    userId: string;
    delta: number;
    kind: CreditKind;
    note: string;
    refId?: string;
    expiresAt?: Date;
    costMicros?: number;
    tokens?: number;
  },
): Promise<boolean> {
  if (entry.refId) {
    const [seen] = await db
      .select({ id: creditEntries.id })
      .from(creditEntries)
      .where(
        and(
          eq(creditEntries.kind, entry.kind),
          eq(creditEntries.refId, entry.refId),
        ),
      )
      .limit(1);
    if (seen) return false;
  }
  await db.insert(creditEntries).values({
    id: `cre_${randomUUID().replaceAll("-", "").slice(0, 16)}`,
    userId: entry.userId,
    delta: entry.delta,
    kind: entry.kind,
    note: entry.note.slice(0, 200),
    refId: entry.refId ?? null,
    expiresAt: entry.expiresAt ?? null,
    costMicros: entry.costMicros ?? null,
    tokens: entry.tokens ?? null,
  });
  return true;
}

export async function creditBalance(db: Db, userId: string): Promise<number> {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${creditEntries.delta}), 0)::int`,
    })
    .from(creditEntries)
    .where(
      and(
        eq(creditEntries.userId, userId),
        or(
          isNull(creditEntries.expiresAt),
          gt(creditEntries.expiresAt, new Date()),
        ),
      ),
    );
  return row?.total ?? 0;
}

export async function recentCredits(db: Db, userId: string, limit = 20) {
  return db
    .select()
    .from(creditEntries)
    .where(eq(creditEntries.userId, userId))
    .orderBy(desc(creditEntries.createdAt))
    .limit(limit);
}

/** Credits used by agent work since the 1st of this month (UTC). */
export async function usedThisMonth(db: Db, userId: string): Promise<number> {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const [row] = await db
    .select({
      used: sql<number>`coalesce(-sum(${creditEntries.delta}), 0)::int`,
    })
    .from(creditEntries)
    .where(
      and(
        eq(creditEntries.userId, userId),
        eq(creditEntries.kind, "run"),
        lt(creditEntries.delta, 0),
        gte(creditEntries.createdAt, start),
      ),
    );
  return row?.used ?? 0;
}

/** True once 80% of the cap (or of this month's credits) is used. */
export function nearLimit(used: number, balance: number, cap: number | null) {
  if (cap) return used >= cap * 0.8;
  return used + balance > 0 && used / (used + balance) >= 0.8;
}
