import type { paths } from "../schema.gen.ts";

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

/** One stubbed contract operation; `path` must be a real contract path. */
export type StubRoute = {
  method: Method;
  path: keyof paths;
  respond: (request: Request) => Response | Promise<Response>;
  /** When this returns true the real API answers instead (e.g. signed in). */
  live?: () => boolean;
};

/** All stubbed operations of one resource. */
export type StubResource = {
  resource: string;
  routes: StubRoute[];
};
