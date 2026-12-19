// Types generated from docs/api/openapi.yaml. Regenerate with `pnpm api:generate`;
// never edit schema.gen.ts by hand, change the contract doc and re-export instead.
import type { components, operations, paths, webhooks } from "./schema.gen.ts";

export { client } from "./client.ts";
export type { components, operations, paths, webhooks };

/** One schema from the contract, e.g. `Schema<"Goal">`. */
export type Schema<Name extends keyof components["schemas"]> =
  components["schemas"][Name];

/**
 * Request body of an operation, whatever its media type (JSON or merge patch),
 * e.g. `RequestBody<"updateGoal">`; `never` when the operation takes no body.
 */
export type RequestBody<Op extends keyof operations> = [
  NonNullable<operations[Op]["requestBody"]>,
] extends [never]
  ? never
  : NonNullable<operations[Op]["requestBody"]> extends {
        content: infer Content;
      }
    ? Content[keyof Content]
    : never;

/** JSON body of an operation's 2xx response; `never` when it returns no body (204). */
export type SuccessBody<Op extends keyof operations> = {
  [Code in keyof operations[Op]["responses"] &
    SuccessCode]: operations[Op]["responses"][Code] extends {
    content: { "application/json": infer Body };
  }
    ? Body
    : never;
}[keyof operations[Op]["responses"] & SuccessCode];

type SuccessCode = 200 | 201 | 202;

/** RFC 9457 problem body every error response returns. */
export type Problem = Schema<"Problem">;
