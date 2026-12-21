import { createDb } from "@/db/index";
import { problemResponse } from "@/lib/api/problem";
import { KeyError, revokeKey } from "@/lib/api-keys";
import { sessionFor } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ keyId: string }> },
): Promise<Response> {
  const session = await sessionFor(request, { keys: false });
  if (!session)
    return problemResponse(
      401,
      "unauthorized",
      "Sign in first",
      "Sign in to manage API keys.",
      {
        requestId: crypto.randomUUID(),
      },
    );
  try {
    await revokeKey(createDb(), session.user.id, (await params).keyId);
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof KeyError)
      return problemResponse(404, "not_found", "Not found", error.message, {
        requestId: crypto.randomUUID(),
      });
    throw error;
  }
}
