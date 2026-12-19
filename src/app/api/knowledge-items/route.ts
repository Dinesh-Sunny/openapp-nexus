// POST /api/knowledge-items: contract operation addKnowledge. Thin route: delegate.
import { handleAddKnowledge } from "@/features/spaces";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handleAddKnowledge(request);
}
