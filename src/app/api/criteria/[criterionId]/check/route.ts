// POST /api/criteria/{criterionId}/check: contract checkCriterion. Thin route: delegate.
import { handleCheckCriterion } from "@/features/goal-plan";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ criterionId: string }> },
) {
  return handleCheckCriterion(request, (await params).criterionId);
}
