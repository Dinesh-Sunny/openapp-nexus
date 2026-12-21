// Stub for agents: empty pages, 404 reads. Swap: remove it from
// ../registry.ts once the real route handlers exist.
import { emptyPage, notFound } from "../respond.ts";
import type { StubResource } from "../types.ts";

export const agents: StubResource = {
  resource: "agents",
  routes: [
    { method: "GET", path: "/agents", respond: () => emptyPage("agents") },
    {
      method: "GET",
      path: "/agents/{agentId}",
      respond: () => notFound("agents"),
    },
  ],
};
