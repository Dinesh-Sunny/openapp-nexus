// GET /api/outputs: contract listOutputs (by taskId). Thin route: delegate.
import { handleListOutputs } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function GET(request: Request) {
  return handleListOutputs(request);
}
