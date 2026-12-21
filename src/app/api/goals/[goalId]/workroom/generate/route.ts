// POST /api/goals/{goalId}/workroom/generate: contract operation generateWorkroom. Thin route: delegate.
import { handleGenerateWorkroom } from "@/features/workroom";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ goalId: string }> },
): Promise<Response> {
  const { goalId } = await params;
  return handleGenerateWorkroom(request, goalId);
}
