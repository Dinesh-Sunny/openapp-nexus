// POST /api/agent-runs/{agentRunId}/stop: contract operation stopRun. Thin route: delegate.
import { handleStopAgentRun } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ agentRunId: string }> },
): Promise<Response> {
  const { agentRunId } = await params;
  return handleStopAgentRun(request, agentRunId);
}
