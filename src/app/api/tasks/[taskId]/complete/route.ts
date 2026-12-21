// POST /api/tasks/{taskId}/complete: contract completeTask. Thin route: delegate.
import { handleCompleteTask } from "@/features/goal-plan";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ taskId: string }> },
) {
  return handleCompleteTask(request, (await params).taskId);
}
