import { market } from "@/features/market";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ talentId: string }> },
): Promise<Response> {
  const p = await params;
  return market.getTalent(request, p.talentId);
}
