// Stub for findings: empty pages, 404 reads, 503 writes. Swap: remove it from
// ../registry.ts once the real route handlers exist.
import { emptyPage } from "../respond.ts";
import type { StubResource } from "../types.ts";

export const findings: StubResource = {
  resource: "findings",
  routes: [
    { method: "GET", path: "/findings", respond: () => emptyPage("findings") },
  ],
};
