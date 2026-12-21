// GET/POST /api/goals/{goalId}/criteria: contract listCriteria, createCriterion. Thin route: delegate.
import {
  handleCreateCriterion,
  handleListCriteria,
} from "@/features/goal-plan";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ goalId: string }> };

export async function GET(request: Request, { params }: Ctx) {
  return handleListCriteria(request, (await params).goalId);
}

export async function POST(request: Request, { params }: Ctx) {
  return handleCreateCriterion(request, (await params).goalId);
}
