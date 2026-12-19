// POST /api/spaces/resolve: contract operation resolveSpace. Thin route: delegate.
import { handleResolveSpace } from "@/features/onboarding";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handleResolveSpace(request);
}
