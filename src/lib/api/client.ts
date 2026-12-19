// The one typed client generated from docs/api/openapi.yaml; every UI→API call uses it.
import createClient from "openapi-fetch";
import type { paths } from "./schema.gen.ts";

export const client = createClient<paths>({ baseUrl: "/api" });
