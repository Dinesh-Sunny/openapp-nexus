// POST /api/spaces/read-link: streams NDJSON profile events for one public link.
import { z } from "zod";
import { createDb } from "@/db/index.ts";
import { modelFor } from "@/lib/ai/models.ts";
import { problemResponse } from "@/lib/api/problem.ts";
import { runProfileAgent } from "@/lib/profile/agent.ts";
import type { ReadLinkEvent } from "@/lib/profile/events.ts";
import { extractPage } from "@/lib/profile/extract.ts";
import { fetchPage, PageFetchError } from "@/lib/profile/fetch.ts";
import { persistFailedRead, persistRead } from "@/lib/profile/persist.ts";
import type {
  Profile,
  ProfileField,
  ProfileFieldValue,
} from "@/lib/profile/schema.ts";

export const runtime = "nodejs";

const MAX_BODY_CHARS = 4_096;

const readLinkBody = z.object({
  url: z.string().trim().min(1).max(2_048),
});

function fetchProblem(error: PageFetchError): Response {
  const status = error.code === "blocked_url" ? 400 : 422;
  const title =
    error.code === "blocked_url"
      ? "Link not allowed"
      : error.code === "timeout"
        ? "Site timed out"
        : error.code === "not_a_business"
          ? "Not a business page"
          : "Site unreachable";
  return problemResponse(status, error.code, title, error.message);
}

export async function POST(request: Request): Promise<Response> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return problemResponse(
      415,
      "unsupported_media_type",
      "Unsupported media type",
      "Send JSON with a url field.",
    );
  }
  const bodyText = await request.text();
  if (bodyText.length > MAX_BODY_CHARS) {
    return problemResponse(
      400,
      "bad_request",
      "Request too large",
      "The request body is too large.",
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
    );
  }
  const body = readLinkBody.safeParse(parsedJson);
  if (!body.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      "Include a url to read.",
    );
  }

  const fetchedAt = new Date();
  let page: Awaited<ReturnType<typeof fetchPage>>;
  let extracted: ReturnType<typeof extractPage>;
  try {
    page = await fetchPage(body.data.url);
    extracted = extractPage(page.html);
  } catch (error) {
    if (error instanceof PageFetchError) return fetchProblem(error);
    console.error("[profile] fetch failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not read that page.",
    );
  }
  const fetchedAtIso = new Date().toISOString();

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ReadLinkEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      const sendField = (
        field: ProfileField,
        status: "found" | "not_found",
        value: ProfileFieldValue<ProfileField>,
        source: Profile[ProfileField]["source"],
      ) => {
        send({ type: "field", field, status, value, source } as ReadLinkEvent);
        if (source) {
          send({ type: "source", field, url: source.url, quote: source.quote });
        }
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
          onField: (event) => {
            sendField(event.field, event.status, event.value, event.source);
          },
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
        console.error("[profile] read failed:", error);
        const message =
          error instanceof Error && error.name === "ProfileModelError"
            ? "The model could not read this page. Try again."
            : "Something went wrong while reading this page. Try again.";
        send({
          type: "step",
          step: "model",
          status: "failed",
          label: "Reading failed",
        });
        try {
          const db = createDb();
          await persistFailedRead(db, {
            url: page.url,
            model: modelFor("profile"),
            steps: [
              {
                action: "Fetched page",
                because:
                  "Read the public page as the only source for the profile",
                tool: "fetch_page",
                occurredAt: fetchedAt.toISOString(),
              },
              {
                action: "Profile extraction failed",
                because: "Both the primary and fallback model failed",
                tool: "model",
                occurredAt: new Date().toISOString(),
              },
            ],
            usedCredits: 0,
            startedAt: fetchedAtIso,
            endedAt: new Date().toISOString(),
            failureClass: "retryable",
          });
        } catch (persistError) {
          console.error("[profile] failed to record failure:", persistError);
        }
        send({
          type: "error",
          code:
            error instanceof Error && error.name === "ProfileModelError"
              ? "model_error"
              : "internal_error",
          message,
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
    },
  });
}
