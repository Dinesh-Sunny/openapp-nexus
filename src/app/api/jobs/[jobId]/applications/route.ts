import { market } from "@/features/market";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ jobId: string }> },
): Promise<Response> {
  const p = await params;
  return market.listApplications(request, p.jobId);
}
