import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "../../../../db/index.ts";
import { user } from "../../../../db/schema/auth.ts";
import { sessionFor } from "../../../../lib/auth/server.ts";
import {
  creditBalance,
  nearLimit,
  PLANS,
  type PlanId,
  usedThisMonth,
} from "../../../../lib/credits.ts";

export const dynamic = "force-dynamic";

/** The signed-in person's plan, credits, this month's use and cap. */
export async function GET(request: Request): Promise<Response> {
  const session = await sessionFor(request);
  if (!session) return Response.json({ signedIn: false }, { status: 200 });
  const db = createDb();
  const plan = (session.user.plan ?? "free") as PlanId;
  const [balance, used, row] = await Promise.all([
    creditBalance(db, session.user.id),
    usedThisMonth(db, session.user.id),
    db
      .select({ cap: user.monthlyCap })
      .from(user)
      .where(eq(user.id, session.user.id))
      .limit(1),
  ]);
  const cap = row[0]?.cap ?? null;
  return Response.json({
    signedIn: true,
    email: session.user.email,
    name: session.user.name,
    plan,
    planName: PLANS[plan]?.name ?? "Free",
    balance,
    usedThisMonth: used,
    monthlyCap: cap,
    nearLimit: nearLimit(used, balance, cap),
  });
}

const capSchema = z.object({
  monthlyCap: z.number().int().min(10).max(1_000_000).nullable(),
});

/** Set or clear the monthly cap. */
export async function PATCH(request: Request): Promise<Response> {
  const session = await sessionFor(request, { keys: false });
  if (!session)
    return Response.json({ error: "Sign in first." }, { status: 401 });
  const parsed = capSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { error: "Pick a cap of at least 10 credits, or none." },
      { status: 400 },
    );
  await createDb()
    .update(user)
    .set({ monthlyCap: parsed.data.monthlyCap, updatedAt: new Date() })
    .where(eq(user.id, session.user.id));
  return Response.json({ monthlyCap: parsed.data.monthlyCap });
}
