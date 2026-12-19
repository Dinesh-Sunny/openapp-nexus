// GET /api/playbook-templates: contract operation listTemplates. Thin route: delegate.
import { handleListPlaybooks } from "@/features/playbooks";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  return handleListPlaybooks(request);
}
