// GET /api/providers/{providerId}/jobs: contract operation listProviderJobs.
import { handleListProviderJobs } from "@/features/providers";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ providerId: string }> },
): Promise<Response> {
  const { providerId } = await params;
  return handleListProviderJobs(request, providerId);
}
