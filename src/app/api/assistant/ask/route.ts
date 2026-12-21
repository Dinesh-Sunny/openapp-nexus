// POST /api/assistant/ask: contract operation askAssistant. Thin route: delegate.
import { handleAskAssistant } from "../../../../features/assistant/index.ts";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(request: Request): Promise<Response> {
  return handleAskAssistant(request);
}
