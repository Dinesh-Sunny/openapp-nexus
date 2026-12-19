// POST /api/spaces/{spaceId}/archive: contract operation archiveSpace. Thin route: delegate.
import { handleArchiveSpace } from "@/features/spaces";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ spaceId: string }> },
): Promise<Response> {
  const { spaceId } = await params;
  return handleArchiveSpace(request, spaceId);
}
