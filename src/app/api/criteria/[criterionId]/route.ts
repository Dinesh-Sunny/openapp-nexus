// PATCH/DELETE /api/criteria/{criterionId}: contract updateCriterion, deleteCriterion. Thin route: delegate.
import {
  handleDeleteCriterion,
  handleUpdateCriterion,
} from "@/features/goal-plan";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ criterionId: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  return handleUpdateCriterion(request, (await params).criterionId);
}

export async function DELETE(request: Request, { params }: Ctx) {
  return handleDeleteCriterion(request, (await params).criterionId);
}
