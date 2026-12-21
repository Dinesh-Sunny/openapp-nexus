import type { StubResource, StubRoute } from "./types.ts";

function toPattern(path: string): RegExp {
  const source = path
    .split("/")
    .map((part) => (part.startsWith("{") ? "[^/]+" : part))
    .join("/");
  return new RegExp(`^${source}$`);
}

/** Finds the stub route for a method and an API path such as `/trends/abc`. */
export function matchStub(
  resources: readonly StubResource[],
  method: string,
  apiPath: string,
): StubRoute | undefined {
  for (const resource of resources) {
    for (const route of resource.routes) {
      if (route.method === method && toPattern(route.path).test(apiPath)) {
        return route;
      }
    }
  }
  return undefined;
}
