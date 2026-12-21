// GET /api/opportunities/{opportunityId}: contract operation getOpportunity. Thin route: delegate.
import { handleGetOpportunity } from "../../../../features/explore/index.ts";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ opportunityId: string }> },
): Promise<Response> {
  const { opportunityId } = await params;
  return handleGetOpportunity(request, opportunityId);
}
