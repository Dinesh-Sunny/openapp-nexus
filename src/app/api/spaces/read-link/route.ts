// POST /api/spaces/read-link: contract operation readLink. Thin route: delegate.
import { handleReadLink } from "@/features/profile";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handleReadLink(request);
}
