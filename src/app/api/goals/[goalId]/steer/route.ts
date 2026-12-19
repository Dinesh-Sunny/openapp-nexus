// POST /api/goals/{goalId}/steer: contract operation steerGoal. Thin route: delegate.
import { handleSteerGoal } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ goalId: string }> },
): Promise<Response> {
  const { goalId } = await params;
  return handleSteerGoal(request, goalId);
}
