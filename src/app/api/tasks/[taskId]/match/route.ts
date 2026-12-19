// POST /api/tasks/{taskId}/match: contract operation matchTask.
import { handleMatchTask } from "@/features/providers";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> },
): Promise<Response> {
  const { taskId } = await params;
  return handleMatchTask(request, taskId);
}
