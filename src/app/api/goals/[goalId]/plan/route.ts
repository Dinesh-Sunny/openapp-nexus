// POST /api/goals/{goalId}/plan: contract operation planGoal. Thin route: delegate.
import { handlePlanGoal } from "@/features/goal-plan";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ goalId: string }> },
): Promise<Response> {
  const { goalId } = await params;
  return handlePlanGoal(request, goalId);
}
