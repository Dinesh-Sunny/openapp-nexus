// Sign-in for Openapp: Better Auth on our Neon database, email one-time code
// only (no passwords, no social). The first code for a new email creates the
// account, which starts with the free credits.
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { anonymous, testUtils } from "better-auth/plugins";
import { emailOTP } from "better-auth/plugins/email-otp";
import { eq } from "drizzle-orm";
import { Resend } from "resend";
import { createDb } from "../../db/index.ts";
import {
  account,
  rateLimit,
  session,
  user,
  verification,
} from "../../db/schema/auth.ts";
import { apiKeys, fitProfiles, spaces } from "../../db/schema/index.ts";
import { identityFromKey } from "../api-keys.ts";
import { GUEST_CREDITS, grantCredits, SIGNUP_CREDITS } from "../credits.ts";
import { siteUrl } from "../site.ts";

/** Test sign-in: never in production, and only when switched on locally. */
export const TEST_LOGIN =
  process.env.NODE_ENV !== "production" &&
  process.env.OPENAPP_TEST_LOGIN === "1";
export const TEST_EMAIL_DOMAIN = "test.openapp.local";

const NO_DB = "postgres://no-database.invalid/none";
const FROM = process.env.AUTH_EMAIL_FROM ?? "Openapp <login@openapp.ai>";

async function sendCode(email: string, otp: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Local development without a mail key: the code shows in the server log.
    console.info(`[auth] sign-in code for ${email}: ${otp}`);
    return;
  }
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from: FROM,
    to: email,
    subject: `${otp} is your Openapp code`,
    text: `Your Openapp sign-in code is ${otp}. It works for 10 minutes. If you didn't ask for it, ignore this email.`,
    html: `<div style="font-family:Inter,system-ui,sans-serif;font-size:15px;color:#0a1f4d"><p>Your Openapp sign-in code:</p><p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:16px 0">${otp}</p><p style="color:#5b6b85">It works for 10 minutes. If you didn't ask for it, ignore this email.</p></div>`,
  });
  if (error) {
    // Resend refuses mail from a resend.dev sender to anyone but the account
    // owner, and from a domain it hasn't verified. Say so instead of
    // pretending the code went out; in development, log the code so you can
    // still sign in.
    console.warn("[auth] code email failed", error.name, error.message);
    if (process.env.NODE_ENV !== "production")
      console.info(`[auth] sign-in code for ${email}: ${otp}`);
    throw new Error("We couldn't send the code email. Try again in a minute.");
  }
}

export const auth = betterAuth({
  baseURL: siteUrl(),
  secret: process.env.BETTER_AUTH_SECRET,
  // The pool connects lazily, so tests without a database can still import this.
  database: drizzleAdapter(createDb(process.env.DATABASE_URL ?? NO_DB), {
    provider: "pg",
    schema: { user, session, account, verification, rateLimit },
  }),
  emailAndPassword: { enabled: false },
  user: {
    additionalFields: {
      // Set only by Stripe webhooks, never from the browser.
      plan: { type: "string", defaultValue: "free", input: false },
      stripeCustomerId: { type: "string", required: false, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    // Signed session copy in a cookie for a minute: most requests skip the
    // session table read.
    cookieCache: { enabled: true, maxAge: 60 },
  },
  rateLimit: {
    enabled: true,
    // Shared across serverless instances, so limits hold on Vercel.
    storage: "database",
    window: 60,
    max: 10,
    // Guests: a few per hour per address, so nobody farms free credits.
    customRules: {
      "/sign-in/anonymous": { window: 3600, max: 3 },
      // Every page reads the session; limiting it signs busy people out.
      "/get-session": false,
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (created) => {
          const guest = Boolean(
            (created as { isAnonymous?: boolean | null }).isAnonymous,
          );
          await grantCredits(createDb(), {
            userId: created.id,
            delta: guest ? GUEST_CREDITS : SIGNUP_CREDITS,
            kind: "signup_bonus",
            note: guest ? "Guest credits" : "Welcome credits",
            refId: `signup:${created.id}`,
          });
        },
      },
    },
  },
  plugins: [
    emailOTP({
      otpLength: 6,
      expiresIn: 600,
      allowedAttempts: 5,
      storeOTP: "hashed",
      // Awaited so a failed send shows an error instead of "We sent a code".
      sendVerificationOTP: async ({ email, otp }) => {
        await sendCode(email, otp);
      },
    }),
    // Try before signing in: a guest session, kept when they sign in later.
    anonymous({
      emailDomainName: "guest.openapp.ai",
      generateName: () => "Guest",
      onLinkAccount: async ({ anonymousUser, newUser }) => {
        const db = createDb();
        const from = anonymousUser.user.id;
        const to = newUser.user.id;
        // Their Goals live in their Spaces: hand the Spaces over.
        await db
          .update(spaces)
          .set({ ownerId: to })
          .where(eq(spaces.ownerId, from));
        await db
          .update(apiKeys)
          .set({ userId: to })
          .where(eq(apiKeys.userId, from));
        // Keep the guest's profile unless the account already has one.
        const [has] = await db
          .select({ id: fitProfiles.userId })
          .from(fitProfiles)
          .where(eq(fitProfiles.userId, to))
          .limit(1);
        if (!has)
          await db
            .update(fitProfiles)
            .set({ userId: to })
            .where(eq(fitProfiles.userId, from));
      },
    }),
    nextCookies(),
    // Local testing only: sign in as a test account without an email code.
    ...(TEST_LOGIN ? [testUtils()] : []),
  ],
});

export type AuthSession = typeof auth.$Infer.Session;

/**
 * The signed-in person for a route handler, or null. An AI tool signs in with
 * an API key (`Authorization: Bearer oa_...`); pass `{ keys: false }` where a
 * key must never be enough (billing, managing keys).
 */
export async function sessionFor(
  request: Request,
  options: { keys?: boolean } = {},
): Promise<AuthSession | null> {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (session) return session;
    if (options.keys === false) return null;
    return await keySession(request);
  } catch {
    return null;
  }
}

async function keySession(request: Request): Promise<AuthSession | null> {
  if (!/^Bearer\s+oa_/i.test(request.headers.get("authorization") ?? ""))
    return null;
  const db = createDb(process.env.DATABASE_URL ?? NO_DB);
  const identity = await identityFromKey(db, request);
  if (!identity) return null;
  const [row] = await db
    .select()
    .from(user)
    .where(eq(user.id, identity.userId))
    .limit(1);
  if (!row) return null;
  return {
    user: row,
    session: {
      id: `apikey:${identity.keyId}`,
      userId: row.id,
      token: "",
      expiresAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
      updatedAt: new Date(),
      ipAddress: null,
      userAgent: "api-key",
    },
  } as unknown as AuthSession;
}
