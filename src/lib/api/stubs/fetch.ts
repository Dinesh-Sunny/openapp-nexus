// fetch for the typed client: answers registered stub operations locally and
// sends every other request to the real API unchanged.

import { matchStub } from "./match.ts";
import { STUB_RESOURCES } from "./registry.ts";
import { notAvailable } from "./respond.ts";
import { currentStubState, SLOW_STUB_MS } from "./state.ts";

const API_PREFIX = "/api";

export const stubFetch: typeof fetch = async (input, init) => {
  const request = input instanceof Request ? input : new Request(input, init);
  const { pathname } = new URL(request.url, "http://localhost");
  if (!pathname.startsWith(API_PREFIX)) return fetch(request);
  const route = matchStub(
    STUB_RESOURCES,
    request.method,
    pathname.slice(API_PREFIX.length),
  );
  if (!route || route.live?.()) return fetch(request);
  const state = currentStubState();
  if (state === "slow") {
    await new Promise((resolve) => setTimeout(resolve, SLOW_STUB_MS));
  }
  if (state === "error") return notAvailable(route.path);
  return route.respond(request);
};
