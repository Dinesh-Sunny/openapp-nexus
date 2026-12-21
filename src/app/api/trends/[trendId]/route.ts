// GET /api/trends/{trendId}: contract operation getTrend. Thin route: delegate.
import { handleGetTrend } from "../../../../features/explore/index.ts";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ trendId: string }> },
): Promise<Response> {
  const { trendId } = await params;
  return handleGetTrend(request, trendId);
}
