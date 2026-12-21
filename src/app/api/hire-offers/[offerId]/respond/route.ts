import { market } from "@/features/market";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ offerId: string }> },
): Promise<Response> {
  const p = await params;
  return market.respondToOffer(request, p.offerId);
}
