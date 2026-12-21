// /api/goals: contract operations listGoals (GET) and createGoal (POST). Thin route: delegate.
import { handleCreateGoal, handleListGoals } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handleCreateGoal(request);
}

export async function GET(request: Request): Promise<Response> {
  return handleListGoals(request);
}
