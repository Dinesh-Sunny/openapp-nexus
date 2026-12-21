import { createDb } from "../../../../db/index.ts";
import { sessionFor } from "../../../../lib/auth/server.ts";
import { BillingError, portalUrl } from "../../../../lib/billing.ts";

export async function POST(request: Request): Promise<Response> {
  const session = await sessionFor(request, { keys: false });
  if (!session) {
    return Response.json({ error: "Sign in first." }, { status: 401 });
  }
  try {
    return Response.json({ url: await portalUrl(createDb(), session.user.id) });
  } catch (err) {
    const status = err instanceof BillingError ? err.status : 500;
    return Response.json(
      {
        error:
          err instanceof BillingError ? err.message : "Couldn't open billing.",
      },
      { status },
    );
  }
}
