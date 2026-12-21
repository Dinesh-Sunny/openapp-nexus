// Stub for payments: empty pages, 404 reads, 503 writes. Swap: remove it from
// ../registry.ts once the real route handlers exist.
import { emptyPage } from "../respond.ts";
import type { StubResource } from "../types.ts";

export const payments: StubResource = {
  resource: "payments",
  routes: [
    { method: "GET", path: "/payments", respond: () => emptyPage("payments") },
  ],
};
