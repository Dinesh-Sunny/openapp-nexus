// Openapp MCP server: Streamable HTTP, stateless (a fresh server per request),
// so it runs on serverless and any AI tool that speaks MCP over HTTP.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createDb } from "../../../db/index.ts";
import { identityFromKey } from "../../../lib/api-keys.ts";
import { resolveCurrentSpace } from "../../spaces/index.ts";
import type { McpContext } from "./call.ts";
import { registerTools } from "./tools.ts";

const INSTRUCTIONS = `Openapp finds competitions, hackathons, grants and earning streams a person can win, and runs agent teams that prepare the work.
Typical flow: openapp_whoami, then openapp_search_opportunities (checked against their Profile), openapp_get_opportunity, openapp_start_goal (free), openapp_plan_goal and openapp_run_task (use credits: ask first, then confirm: true).
Agents prepare drafts; they never post, pay, accept terms or approve. Approvals stay with the person in the Openapp app; give them the link.
Only save Profile facts the person told you. Messages and applications reach other people: show the text and get a yes first.`;

function unauthorized(origin: string): Response {
  return new Response(
    JSON.stringify({
      jsonrpc: "2.0",
      error: {
        code: -32001,
        message: `Missing or invalid Openapp API key. Create one at ${origin}/connect and send it as "Authorization: Bearer oa_...".`,
      },
      id: null,
    }),
    {
      status: 401,
      headers: {
        "content-type": "application/json",
        "www-authenticate": 'Bearer realm="openapp"',
      },
    },
  );
}

export function publicOrigin(request: Request): string {
  // The configured public address when there is one, else where we were called.
  const configured =
    process.env.OPENAPP_PUBLIC_URL || process.env.NEXT_PUBLIC_APP_URL;
  return configured
    ? configured.replace(/\/+$/, "")
    : new URL(request.url).origin;
}

export async function handleMcp(request: Request): Promise<Response> {
  const origin = publicOrigin(request);
  const db = createDb();
  const identity = await identityFromKey(db, request);
  if (!identity) return unauthorized(origin);
  // A key made outside any Space acts in the default one.
  const spaceId =
    identity.spaceId ??
    (await resolveCurrentSpace(db, null, identity.userId))?.id ??
    null;
  const ctx: McpContext = {
    authorization: request.headers.get("authorization") ?? "",
    userId: identity.userId,
    spaceId,
    origin,
  };
  const server = new McpServer(
    { name: "openapp", title: "Openapp", version: "1.0.0" },
    { instructions: INSTRUCTIONS },
  );
  registerTools(server, ctx);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    void server.close();
  }
}
