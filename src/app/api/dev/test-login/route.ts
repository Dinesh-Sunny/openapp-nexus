// Local testing only (OPENAPP_TEST_LOGIN=1, never in production): signs this
// browser in as a test account, e.g. a@test.openapp.local, without an email
// code, so two-person flows can be tested. 404 everywhere else.
import { eq } from "drizzle-orm";
import { createDb } from "@/db/index";
import { user } from "@/db/schema/auth";
import { auth, TEST_EMAIL_DOMAIN, TEST_LOGIN } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

type Helpers = {
  createUser: (o: Record<string, unknown>) => { id: string };
  saveUser: (u: { id: string }) => Promise<{ id: string }>;
  login: (o: { userId: string }) => Promise<{
    cookies: {
      name: string;
      value: string;
      path: string;
      httpOnly?: boolean;
      sameSite?: string;
      expires?: number;
    }[];
  }>;
};

export async function POST(request: Request): Promise<Response> {
  const host = new URL(request.url).hostname;
  if (!TEST_LOGIN || (host !== "localhost" && host !== "127.0.0.1"))
    return new Response("Not found", { status: 404 });
  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    name?: string;
  };
  const email = body.email?.trim().toLowerCase() ?? "";
  if (!email.endsWith(`@${TEST_EMAIL_DOMAIN}`))
    return Response.json(
      { error: `Use an @${TEST_EMAIL_DOMAIN} email.` },
      { status: 400 },
    );
  const ctx = (await auth.$context) as unknown as { test: Helpers };
  const db = createDb();
  const [found] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);
  const id =
    found?.id ??
    (
      await ctx.test.saveUser(
        ctx.test.createUser({
          email,
          name: body.name ?? email.split("@")[0],
          emailVerified: true,
        }),
      )
    ).id;
  const { cookies } = await ctx.test.login({ userId: id });
  const res = Response.json({ userId: id, email });
  for (const c of cookies)
    res.headers.append(
      "set-cookie",
      // expires is in seconds; the signed value must be URL-encoded.
      `${c.name}=${encodeURIComponent(c.value)}; Path=${c.path || "/"}; HttpOnly; SameSite=Lax${
        c.expires ? `; Expires=${new Date(c.expires * 1000).toUTCString()}` : ""
      }`,
    );
  return res;
}
