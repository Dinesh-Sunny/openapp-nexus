// POST /api/spaces/read-idea: contract operation readIdea. Thin route: delegate.
import { handleReadIdea } from "@/features/onboarding";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handleReadIdea(request);
}
