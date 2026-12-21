import { createDb } from "../../../../db/index.ts";
import { BillingError, handleWebhook } from "../../../../lib/billing.ts";

export async function POST(request: Request): Promise<Response> {
  try {
    await handleWebhook(
      createDb(),
      await request.text(),
      request.headers.get("stripe-signature"),
    );
    return Response.json({ received: true });
  } catch (err) {
    const status = err instanceof BillingError ? err.status : 500;
    return Response.json({ error: "Webhook failed." }, { status });
  }
}
