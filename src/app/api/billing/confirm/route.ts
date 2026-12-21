import { z } from "zod";
import { createDb } from "../../../../db/index.ts";
import { sessionFor } from "../../../../lib/auth/server.ts";
import { BillingError, confirmCheckout } from "../../../../lib/billing.ts";

const bodySchema = z.object({ sessionId: z.string().min(8).max(200) });

export async function POST(request: Request): Promise<Response> {
  const session = await sessionFor(request, { keys: false });
  if (!session) {
    return Response.json({ error: "Sign in first." }, { status: 401 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Missing payment." }, { status: 400 });
  }
  try {
    const result = await confirmCheckout(
      createDb(),
      session.user.id,
      parsed.data.sessionId,
    );
    return Response.json(result);
  } catch (err) {
    const status = err instanceof BillingError ? err.status : 500;
    return Response.json(
      {
        error:
          err instanceof BillingError
            ? err.message
            : "Couldn't check the payment.",
      },
      { status },
    );
  }
}
