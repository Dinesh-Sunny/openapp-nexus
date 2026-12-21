import { z } from "zod";
import { createDb } from "@/db/index";
import { getCurrentSpace } from "@/features/spaces";
import { problemResponse } from "@/lib/api/problem";
import { createKey, KeyError, listKeys } from "@/lib/api-keys";
import { sessionFor } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

const unauthorized = () =>
  problemResponse(
    401,
    "unauthorized",
    "Sign in first",
    "Sign in to manage API keys.",
    {
      requestId: crypto.randomUUID(),
    },
  );

export async function GET(request: Request): Promise<Response> {
  const session = await sessionFor(request, { keys: false });
  if (!session) return unauthorized();
  return Response.json({ items: await listKeys(createDb(), session.user.id) });
}

const input = z.object({ name: z.string().trim().min(1).max(60) });

export async function POST(request: Request): Promise<Response> {
  const session = await sessionFor(request, { keys: false });
  if (!session) return unauthorized();
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return problemResponse(
      400,
      "bad_request",
      "Name it",
      "Give the key a name, e.g. Claude Code on my laptop.",
      {
        requestId: crypto.randomUUID(),
      },
    );
  try {
    const db = createDb();
    const space = await getCurrentSpace(request, db);
    const created = await createKey(
      db,
      session.user.id,
      space?.id ?? null,
      parsed.data.name,
    );
    return Response.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof KeyError)
      return problemResponse(
        error.status,
        error.status === 403 ? "forbidden" : "not_found",
        "Can't create key",
        error.message,
        {
          requestId: crypto.randomUUID(),
        },
      );
    throw error;
  }
}
