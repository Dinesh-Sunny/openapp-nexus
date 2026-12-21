import { z } from "zod";
import { createDb } from "../../../../db/index.ts";
import { sessionFor } from "../../../../lib/auth/server.ts";
import { BillingError, startCheckout } from "../../../../lib/billing.ts";

const askSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("plan"),
    plan: z.enum(["grow", "pro"]),
    yearly: z.boolean().default(false),
  }),
  z.object({ kind: z.literal("top_up"), pack: z.enum(["t250", "t600"]) }),
]);

export async function POST(request: Request): Promise<Response> {
  const session = await sessionFor(request, { keys: false });
  if (!session) {
    return Response.json({ error: "Sign in first." }, { status: 401 });
  }
  const parsed = askSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Pick a plan or a pack." }, { status: 400 });
  }
  try {
    const url = await startCheckout(
      createDb(),
      { id: session.user.id, email: session.user.email },
      parsed.data,
    );
    return Response.json({ url });
  } catch (err) {
    const status = err instanceof BillingError ? err.status : 500;
    const message =
      err instanceof BillingError ? err.message : "Couldn't start the payment.";
    return Response.json({ error: message }, { status });
  }
}
