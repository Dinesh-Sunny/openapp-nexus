// GET /api/spaces (listSpaces) and POST /api/spaces (createSpace). Thin routes.
import { handleCreateSpace, handleListSpaces } from "@/features/spaces";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  return handleListSpaces(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleCreateSpace(request);
}
