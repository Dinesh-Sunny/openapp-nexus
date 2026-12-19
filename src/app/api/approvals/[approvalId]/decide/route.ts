// POST /api/approvals/{approvalId}/decide: contract operation decideApproval. Thin route: delegate.
import { handleDecideApproval } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ approvalId: string }> },
): Promise<Response> {
  const { approvalId } = await params;
  return handleDecideApproval(request, approvalId);
}
