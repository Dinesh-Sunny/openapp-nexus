// RFC 9457 problem+json responses, matching components.schemas.Problem.
import { randomUUID } from "node:crypto";
import type { Problem } from "./index.ts";

export const PROBLEM_BASE_URL = "https://openapp.ai/problems";

export function problemResponse(
  status: number,
  code: string,
  title: string,
  detail: string,
): Response {
  const body: Problem = {
    type: `${PROBLEM_BASE_URL}/${code.replaceAll("_", "-")}`,
    title,
    status,
    code,
    detail,
    requestId: randomUUID(),
    retryable:
      status >= 500 || code === "timeout" || code === "url_unreachable",
  };
  return Response.json(body, {
    status,
    headers: { "content-type": "application/problem+json" },
  });
}
