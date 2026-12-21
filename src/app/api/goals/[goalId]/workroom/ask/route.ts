// POST /api/goals/{goalId}/workroom/ask: contract operation askWorkroom. Thin route: delegate.
import { handleAskWorkroom } from "@/features/workroom";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ goalId: string }> },
): Promise<Response> {
  const { goalId } = await params;
  return handleAskWorkroom(request, goalId);
}
