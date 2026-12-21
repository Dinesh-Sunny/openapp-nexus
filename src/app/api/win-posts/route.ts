// GET /api/win-posts: contract operation listWinPosts. Thin route: delegate.
import { handleListWinPosts } from "../../../features/explore/index.ts";

export const runtime = "nodejs";

export async function GET(request: Request): Promise<Response> {
  return handleListWinPosts(request);
}
