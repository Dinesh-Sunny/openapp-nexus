// Openapp MCP endpoint (Streamable HTTP). AI tools connect here with an
// Openapp API key: Authorization: Bearer oa_...
import { handleMcp } from "@/features/mcp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request): Promise<Response> {
  return handleMcp(request);
}

// Stateless server: no server-to-client stream to open, so clients don't poll.
export function GET(): Response {
  return new Response(null, { status: 405, headers: { allow: "POST" } });
}

export async function DELETE(request: Request): Promise<Response> {
  return handleMcp(request);
}
