// POST /api/commit-setup: contract operation planCommitSetup. Thin route: delegate.
import { handlePlanCommitSetup } from "@/features/commit-setup";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handlePlanCommitSetup(request);
}
