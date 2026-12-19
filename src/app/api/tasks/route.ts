// GET /api/tasks: contract operation listTasks. Thin route: delegate.
import { handleListTasks } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  return handleListTasks(request);
}
