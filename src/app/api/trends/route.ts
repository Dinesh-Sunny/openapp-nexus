// GET /api/trends: contract operation listTrends. Thin route: delegate.
import { handleListTrends } from "../../../features/explore/index.ts";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  return handleListTrends(request);
}
