// GET /api/playbook-templates/{templateId}: contract operation getTemplate. Thin route: delegate.
import { handleGetTemplate } from "@/features/goal-plan";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ templateId: string }> },
): Promise<Response> {
  const { templateId } = await params;
  return handleGetTemplate(request, templateId);
}
