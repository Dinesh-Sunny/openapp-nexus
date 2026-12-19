// GET /api/goals/{goalId}: contract operation getGoal. Thin route: delegate.
import { handleGetGoal } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ goalId: string }> },
): Promise<Response> {
  const { goalId } = await params;
  return handleGetGoal(request, goalId);
}
