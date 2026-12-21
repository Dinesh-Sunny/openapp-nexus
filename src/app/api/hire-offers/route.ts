import { market } from "@/features/market";

export const dynamic = "force-dynamic";

export function GET(request: Request): Promise<Response> {
  return market.listOffers(request);
}

export function POST(request: Request): Promise<Response> {
  return market.createOffer(request);
}
