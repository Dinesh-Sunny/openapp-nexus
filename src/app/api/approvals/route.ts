// GET /api/approvals: contract operation listApprovals. Thin route: delegate.
import { handleListApprovals } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  return handleListApprovals(request);
}
