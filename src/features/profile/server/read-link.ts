// POST /spaces/read-link handler logic: gate, rate limit, fetch, stream, persist.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createDb } from "../../../db/index.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { hasSessionCookie, readLinkRequiresSession } from "../access.ts";
import { runProfileAgent } from "../agent.ts";
import type { ReadLinkEvent } from "../events.ts";
import { extractPage } from "../extract.ts";
import { fetchPage, PageFetchError } from "../fetch.ts";
import { persistRead } from "../persist.ts";
import { checkRateLimit } from "../rate-limit.ts";

const MAX_BODY_CHARS = 4_096;

const readLinkBody = z.object({
  url: z.string().trim().min(1).max(2_048),
});

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "local";
}

function fetchProblem(error: PageFetchError, requestId: string): Response {
  const status = error.code === "blocked_url" ? 400 : 422;
  const title =
    error.code === "blocked_url"
      ? "Link not allowed"
      : error.code === "timeout"
        ? "Site timed out"
        : error.code === "not_a_business"
          ? "Not a business page"
          : "Site unreachable";
  return problemResponse(status, error.code, title, error.message, {
    requestId,
  });
}

export async function handleReadLink(request: Request): Promise<Response> {
  const requestId = randomUUID();

  // Explicit S1 gate: open until sign-up exists (S7); env can close it.
  if (readLinkRequiresSession() && !hasSessionCookie(request)) {
    return problemResponse(
      401,
      "not_signed_in",
      "Not signed in",
      "Sign in to read a link.",
      { requestId },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return problemResponse(
      415,
      "unsupported_media_type",
      "Unsupported media type",
      "Send JSON with a url field.",
      { requestId },
    );
  }
  const bodyText = await request.text();
  if (bodyText.length > MAX_BODY_CHARS) {
    return problemResponse(
      400,
      "bad_request",
      "Request too large",
      "The request body is too large.",
      { requestId },
    );
  }
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(bodyText);
  } catch {
    return problemResponse(
      400,
      "bad_request",
      "Invalid JSON",
      "The request body must be valid JSON.",
      { requestId },
    );
  }
  const body = readLinkBody.safeParse(parsedJson);
  if (!body.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      "Include a url to read.",
      { requestId },
    );
  }

  const retryAfter = checkRateLimit(clientKey(request));
  if (retryAfter !== null) {
    return problemResponse(
      429,
      "rate_limited",
      "Too many reads",
      "Wait a moment before reading another link.",
      { requestId, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const fetchedAt = new Date();
  let page: Awaited<ReturnType<typeof fetchPage>>;
  let extracted: ReturnType<typeof extractPage>;
  try {
    page = await fetchPage(body.data.url);
    extracted = extractPage(page.html);
  } catch (error) {
    if (error instanceof PageFetchError) return fetchProblem(error, requestId);
    console.error("[profile] fetch failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not read that page.",
      { requestId },
    );
  }
  const fetchedAtIso = fetchedAt.toISOString();

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ReadLinkEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };

      try {
        send({
          type: "step",
          step: "fetch_page",
          status: "done",
          label: `Fetched ${page.url}`,
        });
        send({
          type: "step",
          step: "extract",
          status: "done",
          label: `Read ${extracted.text.length.toLocaleString("en-GB")} characters of page text`,
        });
        send({
          type: "step",
          step: "model",
          status: "start",
          label: "Reading the page for profile fields",
        });

        const result = await runProfileAgent({
          url: page.url,
          pageText: extracted.text,
          onEvent: send,
        });

        send({
          type: "step",
          step: "model",
          status: "done",
          label: `Profile fields read with ${result.model}`,
        });
        send({
          type: "step",
          step: "save",
          status: "start",
          label: "Saving the Space profile",
        });

        const db = createDb();
        const citations = Object.values(result.profile).flatMap((entry) =>
          entry.status === "found" && entry.source
            ? [
                {
                  type: "web" as const,
                  id: entry.source.url,
                  title: entry.source.quote,
                },
              ]
            : [],
        );
        const saved = await persistRead(db, {
          url: page.url,
          pageTitle: extracted.title,
          profile: result.profile,
          model: result.model,
          steps: [
            {
              action: "Fetched page",
              because:
                "Read the public page as the only source for the profile",
              tool: "fetch_page",
              occurredAt: fetchedAt.toISOString(),
            },
            ...result.steps,
            {
              action: "Saved profile and sources",
              because: "So the next step can use the Space profile",
              tool: "save",
              occurredAt: new Date().toISOString(),
            },
          ],
          citations,
          usedCredits: result.usedCredits,
          startedAt: fetchedAtIso,
          endedAt: new Date().toISOString(),
        });
        send({
          type: "step",
          step: "save",
          status: "done",
          label: "Saved profile and sources",
        });
        send({
          type: "done",
          spaceId: saved.spaceId,
          agentRunId: saved.agentRunId,
        });
      } catch (error) {
        // No Space or AgentRun is written for a failed read, so no orphan
        // active Space is left behind.
        console.error("[profile] read failed:", error);
        send({
          type: "step",
          step: "model",
          status: "failed",
          label: "Reading failed",
        });
        send({
          type: "error",
          code:
            error instanceof Error && error.name === "ProfileModelError"
              ? "model_error"
              : "internal_error",
          message:
            error instanceof Error && error.name === "ProfileModelError"
              ? "The model could not read this page. Try again."
              : "Something went wrong while reading this page. Try again.",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "content-type": "application/x-ndjson; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
      "Request-Id": requestId,
    },
  });
}
