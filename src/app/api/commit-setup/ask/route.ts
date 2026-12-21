// POST /api/commit-setup/ask: contract operation askCommitSetup. Thin route: delegate.
import { handleAskCommitSetup } from "@/features/commit-setup";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handleAskCommitSetup(request);
}
