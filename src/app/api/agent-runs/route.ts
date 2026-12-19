// GET /api/agent-runs: contract operation listAgentRuns. Thin route: delegate.
import { handleListAgentRuns } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  return handleListAgentRuns(request);
}
