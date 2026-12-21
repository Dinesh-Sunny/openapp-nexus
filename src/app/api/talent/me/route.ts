import { market } from "@/features/market";

export const dynamic = "force-dynamic";

export function GET(request: Request): Promise<Response> {
  return market.getMyTalent(request);
}

export function PUT(request: Request): Promise<Response> {
  return market.saveMyTalent(request);
}
