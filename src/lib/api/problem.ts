// RFC 9457 problem+json responses, matching components.schemas.Problem.
import { randomUUID } from "node:crypto";
import type { Problem } from "./index.ts";

export const PROBLEM_BASE_URL = "https://openapp.ai/problems";

export interface ProblemOptions {
  requestId?: string;
  headers?: Record<string, string>;
  /** Path of the thing the problem is about, e.g. the Goal that already exists. */
  instance?: string;
}

export function problemResponse(
  status: number,
  code: string,
  title: string,
  detail: string,
  options: ProblemOptions = {},
): Response {
  const requestId = options.requestId ?? randomUUID();
  const body: Problem = {
    type: `${PROBLEM_BASE_URL}/${code.replaceAll("_", "-")}`,
    title,
    status,
    code,
    detail,
    ...(options.instance ? { instance: options.instance } : {}),
    requestId,
    retryable:
      status >= 500 || code === "timeout" || code === "url_unreachable",
  };
  return Response.json(body, {
    status,
    headers: {
      "content-type": "application/problem+json",
      "Request-Id": requestId,
      ...options.headers,
    },
  });
}
