// POST /api/tasks/{taskId}/run: contract runTask. Thin route: delegate.
import { handleRunTask } from "@/features/goal-plan";

export const runtime = "nodejs";
// One agent run can take up to two minutes.
export const maxDuration = 300;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> },
) {
  return handleRunTask(request, (await params).taskId);
}
