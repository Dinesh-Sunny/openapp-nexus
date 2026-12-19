// POST /api/matches/{matchId}/decline: contract operation declineJob.
import { handleDeclineJob } from "@/features/providers";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> },
): Promise<Response> {
  const { matchId } = await params;
  return handleDeclineJob(request, matchId);
}
