// Stub for connections: empty pages, 404 reads, 503 writes. Swap: remove it from
// ../registry.ts once the real route handlers exist.
import { emptyPage, notAvailable } from "../respond.ts";
import type { StubResource } from "../types.ts";

export const connections: StubResource = {
  resource: "connections",
  routes: [
    {
      method: "GET",
      path: "/connections",
      respond: () => emptyPage("connections"),
    },
    {
      method: "POST",
      path: "/connections",
      respond: () => notAvailable("connections"),
    },
    {
      method: "DELETE",
      path: "/connections/{connectionId}",
      respond: () => notAvailable("connections"),
    },
  ],
};
