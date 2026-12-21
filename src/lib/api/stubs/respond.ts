// Response builders shared by every stub resource. Bodies follow the contract:
// list operations return an empty Page, reads a 404 Problem and writes a 503
// Problem, so nothing on screen is invented.
import type { Problem } from "../index.ts";

export const STUB_HEADER = "x-openapp-stub";

function problem(
  resource: string,
  status: number,
  title: string,
  detail: string,
) {
  const body: Problem = {
    type: `https://openapp.ai/problems/${status === 404 ? "not_found" : "not_available_yet"}`,
    title,
    status,
    detail,
    code: status === 404 ? "not_found" : "not_available_yet",
    retryable: status !== 404,
    requestId: `stub-${resource}`,
  };
  return Response.json(body, {
    status,
    headers: {
      "content-type": "application/problem+json",
      [STUB_HEADER]: resource,
    },
  });
}

export function emptyPage(resource: string) {
  return Response.json({ items: [] }, { headers: { [STUB_HEADER]: resource } });
}

export function notFound(resource: string) {
  return problem(
    resource,
    404,
    "Not found",
    `No ${resource} with that id yet.`,
  );
}

export function notAvailable(resource: string) {
  return problem(resource, 503, "Coming soon", "This is coming soon.");
}
