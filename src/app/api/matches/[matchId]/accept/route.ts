// POST /api/matches/{matchId}/accept: contract operation acceptJob.
import { handleAcceptJob } from "@/features/providers";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> },
): Promise<Response> {
  const { matchId } = await params;
  return handleAcceptJob(request, matchId);
}
