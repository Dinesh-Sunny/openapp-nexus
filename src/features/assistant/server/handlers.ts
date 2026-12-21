// POST /assistant/ask: the main agent beside every page. Read-only: answers
// with rows and proposes actions the owner taps; it changes nothing itself.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createDb } from "../../../db/index.ts";
import { withMeter } from "../../../lib/ai/meter.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { checkRateLimit, clientKey } from "../../../lib/api/rate-limit.ts";
import { chargeCredits, checkCredits } from "../../../lib/charge.ts";
import { getCurrentSpace } from "../../spaces/index.ts";
import { askAssistant } from "./agent.ts";

const askSchema = z.object({
  message: z.string().trim().min(1).max(9000),
  page: z.string().max(300).optional(),
  spaceId: z.string().max(100).optional(),
  fitProfile: z.unknown().optional(),
  history: z
    .array(
      z.object({
        role: z.enum(["you", "agent"]),
        text: z.string().max(1500),
      }),
    )
    .max(12)
    .optional(),
});

export async function handleAskAssistant(request: Request): Promise<Response> {
  const requestId = randomUUID();
  const parsed = askSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return problemResponse(
      400,
      "bad_request",
      "Message needed",
      "Send a message between 1 and 1000 characters.",
      { requestId },
    );
  const retryAfter = checkRateLimit(`assistant:${clientKey(request)}`);
  if (retryAfter !== null)
    return problemResponse(
      429,
      "rate_limited",
      "Too many questions",
      "Wait a moment and ask again.",
      { requestId, headers: { "Retry-After": String(retryAfter) } },
    );
  if (!process.env.FIREWORKS_API_KEY)
    return Response.json(
      {
        reply:
          "The main agent needs its AI key to answer. Ask the admin to set it, then try again.",
        rows: [],
        actions: [],
        model: "offline",
      },
      { headers: { "Request-Id": requestId } },
    );
  try {
    const db = createDb();
    const payer = await checkCredits(db, request, "ask", requestId);
    if (payer instanceof Response) return payer;
    // The Space comes from the session cookie, never from the body alone.
    const space = await getCurrentSpace(request, db);
    const { result: answer, meter } = await withMeter(() =>
      askAssistant(
        db,
        parsed.data as Parameters<typeof askAssistant>[1],
        space?.id ?? null,
      ),
    );
    await chargeCredits(
      db,
      payer,
      meter,
      "Asked the main agent",
      `ask:${requestId}`,
    );
    return Response.json(answer, { headers: { "Request-Id": requestId } });
  } catch (error) {
    console.warn(
      `[assistant] ask failed (${requestId})`,
      (error as Error).name,
      (error as Error).message?.slice(0, 200),
    );
    return Response.json(
      {
        reply:
          "I couldn't finish that just now. Try asking again, or a bit more simply.",
        rows: [],
        actions: [],
        model: "error",
      },
      { headers: { "Request-Id": requestId } },
    );
  }
}
