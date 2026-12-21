// Stripe (test mode first): Checkout for plans and top-ups, the customer
// portal, and one idempotent fulfil() used by both the webhook and the
// return page, so credits land even before a webhook is set up locally.

import { eq } from "drizzle-orm";
import Stripe from "stripe";
import type { Db } from "../db/index.ts";
import { user } from "../db/schema/auth.ts";
import {
  grantCredits,
  PLANS,
  type PlanId,
  TOP_UPS,
  type TopUpId,
} from "./credits.ts";
import { siteUrl } from "./site.ts";

export class BillingError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function stripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new BillingError(503, "Payments aren't set up yet.");
  return new Stripe(key);
}

function appUrl(): string {
  return siteUrl();
}

export type CheckoutAsk =
  | { kind: "plan"; plan: Exclude<PlanId, "free">; yearly: boolean }
  | { kind: "top_up"; pack: TopUpId };

async function customerFor(
  db: Db,
  stripe: Stripe,
  who: { id: string; email: string },
): Promise<string> {
  const [row] = await db
    .select({ customer: user.stripeCustomerId })
    .from(user)
    .where(eq(user.id, who.id))
    .limit(1);
  if (row?.customer) return row.customer;
  const customer = await stripe.customers.create({
    email: who.email,
    metadata: { userId: who.id },
  });
  await db
    .update(user)
    .set({ stripeCustomerId: customer.id, updatedAt: new Date() })
    .where(eq(user.id, who.id));
  return customer.id;
}

export async function startCheckout(
  db: Db,
  who: { id: string; email: string },
  ask: CheckoutAsk,
): Promise<string> {
  const stripe = stripeClient();
  const customer = await customerFor(db, stripe, who);
  const base = appUrl();
  const common = {
    customer,
    client_reference_id: who.id,
    success_url: `${base}/pricing?paid={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/pricing?cancelled=1`,
    allow_promotion_codes: true,
  } satisfies Partial<Stripe.Checkout.SessionCreateParams>;

  if (ask.kind === "top_up") {
    const pack = TOP_UPS[ask.pack];
    const session = await stripe.checkout.sessions.create({
      ...common,
      mode: "payment",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "gbp",
            unit_amount: pack.pricePence,
            product_data: {
              name: `${pack.credits} Openapp credits`,
              description: "Top-up credits never expire.",
            },
          },
        },
      ],
      metadata: {
        userId: who.id,
        kind: "top_up",
        credits: String(pack.credits),
      },
    });
    if (!session.url) throw new BillingError(502, "Stripe gave no page.");
    return session.url;
  }

  const plan = PLANS[ask.plan];
  const session = await stripe.checkout.sessions.create({
    ...common,
    mode: "subscription",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "gbp",
          unit_amount: ask.yearly ? plan.yearlyPence : plan.pricePence,
          recurring: { interval: ask.yearly ? "year" : "month" },
          product_data: {
            name: `Openapp ${plan.name}`,
            description: `${plan.monthlyCredits.toLocaleString("en-GB")} credits a month`,
          },
        },
      },
    ],
    metadata: { userId: who.id, kind: "plan", plan: ask.plan },
    subscription_data: { metadata: { userId: who.id, plan: ask.plan } },
  });
  if (!session.url) throw new BillingError(502, "Stripe gave no page.");
  return session.url;
}

function inAMonth(): Date {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d;
}

async function setPlan(db: Db, userId: string, plan: PlanId) {
  await db
    .update(user)
    .set({ plan, updatedAt: new Date() })
    .where(eq(user.id, userId));
}

/** Apply a paid Checkout session once. Safe to call many times. */
export async function fulfilCheckout(
  db: Db,
  session: Stripe.Checkout.Session,
): Promise<{ applied: boolean; kind?: string }> {
  if (session.payment_status !== "paid") return { applied: false };
  const userId = session.metadata?.userId ?? session.client_reference_id;
  if (!userId) return { applied: false };
  if (session.metadata?.kind === "top_up") {
    const credits = Number(session.metadata.credits ?? 0);
    const applied = await grantCredits(db, {
      userId,
      delta: credits,
      kind: "top_up",
      note: `Top-up, ${credits} credits`,
      refId: session.id,
    });
    return { applied, kind: "top_up" };
  }
  const plan = (session.metadata?.plan ?? "") as PlanId;
  if (!(plan in PLANS) || plan === "free") return { applied: false };
  await setPlan(db, userId, plan);
  const applied = await grantCredits(db, {
    userId,
    delta: PLANS[plan].monthlyCredits,
    kind: "plan",
    note: `${PLANS[plan].name} plan credits`,
    refId: `checkout:${session.id}`,
    expiresAt: inAMonth(),
  });
  return { applied, kind: "plan" };
}

/** The return page calls this so credits show even without a webhook. */
export async function confirmCheckout(
  db: Db,
  userId: string,
  sessionId: string,
) {
  const stripe = stripeClient();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const owner = session.metadata?.userId ?? session.client_reference_id;
  if (owner !== userId) throw new BillingError(404, "Payment not found.");
  return fulfilCheckout(db, session);
}

/** Stripe webhook: verify, then apply. Monthly renewals refill plan credits. */
export async function handleWebhook(
  db: Db,
  rawBody: string,
  signature: string | null,
): Promise<void> {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !signature) throw new BillingError(400, "Not signed.");
  const stripe = stripeClient();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, secret);
  } catch {
    throw new BillingError(400, "Bad signature.");
  }
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await fulfilCheckout(db, event.data.object);
      return;
    case "invoice.paid": {
      const invoice = event.data.object;
      if (invoice.billing_reason !== "subscription_cycle") return;
      const meta = invoice.parent?.subscription_details?.metadata ?? {};
      const userId = meta.userId;
      const plan = meta.plan as PlanId | undefined;
      if (!userId || !plan || !(plan in PLANS) || !invoice.id) return;
      await grantCredits(db, {
        userId,
        delta: PLANS[plan].monthlyCredits,
        kind: "plan",
        note: `${PLANS[plan].name} plan credits`,
        refId: `invoice:${invoice.id}`,
        expiresAt: inAMonth(),
      });
      return;
    }
    case "customer.subscription.deleted": {
      const userId = event.data.object.metadata?.userId;
      if (userId) await setPlan(db, userId, "free");
      return;
    }
    default:
      return;
  }
}

export async function portalUrl(db: Db, userId: string): Promise<string> {
  const stripe = stripeClient();
  const [row] = await db
    .select({ customer: user.stripeCustomerId })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  if (!row?.customer) throw new BillingError(404, "No payments yet.");
  const session = await stripe.billingPortal.sessions.create({
    customer: row.customer,
    return_url: `${appUrl()}/pricing`,
  });
  return session.url;
}
