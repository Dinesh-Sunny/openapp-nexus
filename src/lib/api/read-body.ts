// Shared request helpers for route handlers that take a JSON body and are
// rate limited: parse and validate with zod, or answer with a Problem.
import type { z } from "zod";
import { problemResponse } from "./problem.ts";
import { checkRateLimit, clientKey } from "./rate-limit.ts";

export async function readJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  requestId: string,
) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return {
      error: problemResponse(
        400,
        "bad_request",
        "Invalid JSON",
        "Send a JSON body.",
        { requestId },
      ),
    };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    return {
      error: problemResponse(
        400,
        "bad_request",
        "Check the request",
        parsed.error.issues[0]?.message ?? "Invalid body.",
        { requestId },
      ),
    };
  return { data: parsed.data };
}

export function rateLimited(request: Request, key: string, requestId: string) {
  const retryAfter = checkRateLimit(`${key}:${clientKey(request)}`);
  if (retryAfter === null) return null;
  return problemResponse(
    429,
    "rate_limited",
    "Too many requests",
    "Wait a moment and try again.",
    {
      requestId,
      headers: { "Retry-After": String(retryAfter) },
    },
  );
}
