// Stub for audits: empty pages, 404 reads, 503 writes. Swap: remove it from
// ../registry.ts once the real route handlers exist.
import { emptyPage, notAvailable, notFound } from "../respond.ts";
import type { StubResource } from "../types.ts";

export const audits: StubResource = {
  resource: "audits",
  routes: [
    { method: "GET", path: "/audits", respond: () => emptyPage("audits") },
    { method: "POST", path: "/audits", respond: () => notAvailable("audits") },
    {
      method: "GET",
      path: "/audits/{auditId}",
      respond: () => notFound("audits"),
    },
  ],
};
