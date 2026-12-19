// GET /api/spaces/{spaceId} (getSpace) and PATCH (updateSpace). Thin routes: delegate.
import { handleGetSpace, handleUpdateSpace } from "@/features/spaces";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ spaceId: string }> },
): Promise<Response> {
  const { spaceId } = await params;
  return handleGetSpace(request, spaceId);
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ spaceId: string }> },
): Promise<Response> {
  const { spaceId } = await params;
  return handleUpdateSpace(request, spaceId);
}
