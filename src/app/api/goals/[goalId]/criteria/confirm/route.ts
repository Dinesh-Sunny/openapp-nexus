// POST /api/goals/{goalId}/criteria/confirm: contract confirmCriteria. Thin route: delegate.
import { handleConfirmCriteria } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ goalId: string }> },
) {
  return handleConfirmCriteria(request, (await params).goalId);
}
