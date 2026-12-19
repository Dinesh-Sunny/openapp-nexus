// GET /api/agent-runs/{agentRunId}: contract operation getAgentRun. Thin route: delegate.
import { handleGetAgentRun } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ agentRunId: string }> },
): Promise<Response> {
  const { agentRunId } = await params;
  return handleGetAgentRun(request, agentRunId);
}
