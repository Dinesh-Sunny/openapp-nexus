// POST /api/fit-profile/read: contract operation readFitText. Thin route: delegate.
import { handleReadFitText } from "@/features/fit";

export const runtime = "nodejs";

export async function POST(request: Request): Promise<Response> {
  return handleReadFitText(request);
}
