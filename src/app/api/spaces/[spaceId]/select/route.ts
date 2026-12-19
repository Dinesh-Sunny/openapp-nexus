// POST /api/spaces/{spaceId}/select: contract operation selectSpace.
// Sets the httpOnly current-Space cookie; thin route: delegate.
import { handleSelectSpace } from "@/features/spaces";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ spaceId: string }> },
): Promise<Response> {
  const { spaceId } = await params;
  return handleSelectSpace(request, spaceId);
}
