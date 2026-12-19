// POST /api/goals: contract operation createGoal. Thin route: delegate.
import { handleCreateGoal } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handleCreateGoal(request);
}
