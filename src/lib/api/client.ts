// The one typed client generated from docs/api/openapi.yaml; every UI→API call uses it.
// Resources without real data yet answer from typed stubs (see ./stubs, STUBS.md).
import createClient from "openapi-fetch";
import { startGuestSession } from "../auth/client.ts";
import type { paths } from "./schema.gen.ts";
import { stubFetch } from "./stubs/index.ts";

/**
 * No sign-in to try: when a signed-out visitor does something (a POST, PATCH or
 * DELETE) and the API answers 401 not_signed_in, start a guest session and send
 * the request once more. Reads never start one, so browsing stays anonymous.
 */
export async function guestRetryFetch(
  input: Request,
  send: (request: Request) => Promise<Response> = stubFetch,
  startGuest: () => Promise<boolean> = startGuestSession,
): Promise<Response> {
  const writes = input.method !== "GET" && input.method !== "HEAD";
  const spare = writes ? input.clone() : null;
  const response = await send(input);
  if (!spare || response.status !== 401) return response;
  const code = await response
    .clone()
    .json()
    .then((body: { code?: unknown }) => body?.code)
    .catch(() => null);
  if (code !== "not_signed_in") return response;
  if (!(await startGuest())) return response;
  return send(spare);
}

export const client = createClient<paths>({
  baseUrl: "/api",
  fetch: (input) => guestRetryFetch(input),
});
