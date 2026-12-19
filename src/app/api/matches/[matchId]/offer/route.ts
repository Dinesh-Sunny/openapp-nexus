// POST /api/matches/{matchId}/offer: contract operation offerMatch.
import { handleOfferMatch } from "@/features/providers";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> },
): Promise<Response> {
  const { matchId } = await params;
  return handleOfferMatch(request, matchId);
}
