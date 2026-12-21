// POST /api/goals/{goalId}/criteria/draft: contract draftCriteria. Thin route: delegate.
import { handleDraftCriteria } from "@/features/goal-plan";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ goalId: string }> },
) {
  return handleDraftCriteria(request, (await params).goalId);
}
