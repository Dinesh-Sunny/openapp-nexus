import { market } from "@/features/market";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ jobId: string; applicationId: string }> },
): Promise<Response> {
  const p = await params;
  return market.respondToApplication(request, p.jobId, p.applicationId);
}
