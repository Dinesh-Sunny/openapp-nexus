// GET /api/opportunities: contract operation listOpportunities. Thin route: delegate.
import { handleListOpportunities } from "../../../features/explore/index.ts";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  return handleListOpportunities(request);
}
