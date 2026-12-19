// GET /api/providers: contract operation listProviders. Thin route: delegate.
import { handleListProviders } from "@/features/providers";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  return handleListProviders(request);
}
