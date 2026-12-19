// GET /api/spaces/{spaceId}: contract operation getSpace. Thin route: delegate.
import { handleGetSpace } from "@/features/spaces";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ spaceId: string }> },
): Promise<Response> {
  const { spaceId } = await params;
  return handleGetSpace(request, spaceId);
}
