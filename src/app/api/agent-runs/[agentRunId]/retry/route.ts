// POST /api/agent-runs/{agentRunId}/retry: contract operation retryRun. Thin route: delegate.
import { handleRetryAgentRun } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ agentRunId: string }> },
): Promise<Response> {
  const { agentRunId } = await params;
  return handleRetryAgentRun(request, agentRunId);
}
