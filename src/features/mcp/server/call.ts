// Calls Openapp's own route handlers in-process for an MCP tool, as the
// person who owns the API key, in the key's Space. Nothing about identity or
// Space ever comes from the model.
import { SPACE_COOKIE } from "../../spaces/constants.ts";

export type McpContext = {
  /** The caller's own `Authorization` header (a verified Openapp key). */
  authorization: string;
  userId: string;
  spaceId: string | null;
  /** Openapp's web address, for links back to the app. */
  origin: string;
};

export type ApiResult<T = unknown> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; message: string };

type Options = {
  method?: "GET" | "POST" | "PUT" | "PATCH";
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
};

export async function callApi<T = unknown>(
  ctx: McpContext,
  path: string,
  handler: (request: Request) => Promise<Response>,
  options: Options = {},
): Promise<ApiResult<T>> {
  const url = new URL(`/api${path}`, ctx.origin);
  // List endpoints check the Space they're asked about is the current one.
  if (
    ctx.spaceId &&
    (options.method ?? "GET") === "GET" &&
    options.body === undefined
  )
    url.searchParams.set("spaceId", ctx.spaceId);
  for (const [k, v] of Object.entries(options.query ?? {}))
    if (v !== undefined) url.searchParams.set(k, String(v));
  const headers = new Headers({
    authorization: ctx.authorization,
    "idempotency-key": crypto.randomUUID(),
    "x-forwarded-for": `mcp:${ctx.userId}`,
  });
  if (ctx.spaceId)
    headers.set("cookie", `${SPACE_COOKIE}=${encodeURIComponent(ctx.spaceId)}`);
  if (options.body !== undefined)
    headers.set("content-type", "application/json");
  const response = await handler(
    new Request(url, {
      method: options.method ?? (options.body === undefined ? "GET" : "POST"),
      headers,
      ...(options.body === undefined
        ? {}
        : { body: JSON.stringify(options.body) }),
    }),
  );
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (response.ok)
    return { ok: true, status: response.status, data: data as T };
  const problem = (data ?? {}) as { detail?: string; title?: string };
  return {
    ok: false,
    status: response.status,
    message:
      problem.detail ?? problem.title ?? `Openapp answered ${response.status}.`,
  };
}
