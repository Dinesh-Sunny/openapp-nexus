import { market } from "@/features/market";

export const dynamic = "force-dynamic";

export function GET(request: Request): Promise<Response> {
  return market.listJobs(request);
}

export function POST(request: Request): Promise<Response> {
  return market.postJob(request);
}
