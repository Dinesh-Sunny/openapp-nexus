// Credits for agent work. checkCredits() runs before the work: guests pass
// in local dev (production needs a session unless OPENAPP_REQUIRE_AUTH=0),
// signed-in people need at least the usual cost. chargeCredits() runs after
// the work succeeds, so a failed run costs nothing, and charges what the AI
// work really cost at Fireworks with our markup (see lib/ai/pricing.ts).

import { and, eq, sql } from "drizzle-orm";
import type { Db } from "../db/index.ts";
import { user } from "../db/schema/auth.ts";
import { creditEntries } from "../db/schema/billing.ts";
import { type Meter, meterTotals } from "./ai/meter.ts";
import { creditsFor, wholeCreditsDue } from "./ai/pricing.ts";
import { requiresSession } from "./api/access.ts";
import { problemResponse } from "./api/problem.ts";
import { sessionFor } from "./auth/server.ts";
import { creditBalance, grantCredits, usedThisMonth } from "./credits.ts";

/** Least credits each kind of work needs before it starts (a fair upper
 * estimate). The real charge comes from the meter afterwards. */
export const MIN_BALANCE = {
  plan_goal: 1,
  run_task: 1,
  ask: 1,
} as const;
export type CostKey = keyof typeof MIN_BALANCE;

export type Payer = { userId: string | null };

export async function checkCredits(
  db: Db,
  request: Request,
  cost: CostKey,
  requestId: string,
): Promise<Payer | Response> {
  const session = await sessionFor(request);
  if (!session) {
    if (requiresSession("OPENAPP_REQUIRE_AUTH"))
      return problemResponse(
        401,
        "unauthorized",
        "Sign in first",
        "Sign in with your email to use your agents. New accounts get 1,000 free credits.",
        { requestId },
      );
    return { userId: null };
  }
  const balance = await creditBalance(db, session.user.id);
  if (balance < MIN_BALANCE[cost])
    return problemResponse(
      402,
      "payment_required",
      "Out of credits",
      `You have ${balance} credits left. Top up or upgrade to keep going.`,
      { requestId },
    );
  const [row] = await db
    .select({ cap: user.monthlyCap })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);
  if (row?.cap) {
    const used = await usedThisMonth(db, session.user.id);
    if (used + MIN_BALANCE[cost] > row.cap)
      return problemResponse(
        402,
        "payment_required",
        "Monthly cap reached",
        `Your agents used ${used} of your ${row.cap}-credit monthly cap, so they paused. Raise the cap from your account (bottom left) to keep going.`,
        { requestId },
      );
  }
  return { userId: session.user.id };
}

/** Records the metered work and takes the whole credits it brings the
 * person to. Returns the credits taken (often 0 for a quick answer: the
 * cost carries over to the next piece of work). */
export async function chargeCredits(
  db: Db,
  payer: Payer,
  meter: Meter,
  note: string,
  refId: string,
): Promise<number> {
  const t = meterTotals(meter);
  if (t.calls === 0) return 0;
  const micros = Math.round(t.usd * 1_000_000);
  if (process.env.NODE_ENV !== "production")
    console.info(
      `[credits] ${note}: ${t.calls} calls, ${t.tokens} tokens, $${t.usd.toFixed(5)} = ${creditsFor(t.usd).toFixed(3)} credits${payer.userId ? "" : " (guest, not charged)"}`,
    );
  if (!payer.userId) return 0;
  try {
    const [row] = await db
      .select({
        spent: sql<number>`coalesce(sum(${creditEntries.costMicros}), 0)::bigint`,
      })
      .from(creditEntries)
      .where(
        and(
          eq(creditEntries.userId, payer.userId),
          eq(creditEntries.kind, "run"),
        ),
      );
    const before = Number(row?.spent ?? 0);
    const due = wholeCreditsDue(before, before + micros);
    await grantCredits(db, {
      userId: payer.userId,
      delta: -due,
      kind: "run",
      note,
      refId,
      costMicros: micros,
      tokens: t.tokens,
    });
    return due;
  } catch (error) {
    console.warn("[credits] charge failed", (error as Error).message);
    return 0;
  }
}
