// GET /api/tasks/{taskId}/matches: contract operation listTaskMatches.
import { handleListTaskMatches } from "@/features/providers";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> },
): Promise<Response> {
  const { taskId } = await params;
  return handleListTaskMatches(request, taskId);
}
