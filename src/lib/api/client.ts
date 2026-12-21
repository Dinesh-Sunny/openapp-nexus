// The one typed client generated from docs/api/openapi.yaml; every UI→API call uses it.
// Resources without real data yet answer from typed stubs (see ./stubs, STUBS.md).
import createClient from "openapi-fetch";
import type { paths } from "./schema.gen.ts";
import { stubFetch } from "./stubs/index.ts";

export const client = createClient<paths>({
  baseUrl: "/api",
  fetch: stubFetch,
});
