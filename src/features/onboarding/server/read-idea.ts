// POST /spaces/read-idea (readIdea): stream an idea profile from the user's own
// words into the chosen Space, save it with follow-up questions as
// KnowledgeItems plus one AgentRun, and send `done` only after they are saved.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createDb, type Db } from "../../../db/index.ts";
import { agentRuns, knowledgeItems } from "../../../db/schema/index.ts";
import { hasSessionCookie, requiresSession } from "../../../lib/api/access.ts";
import type { Schema } from "../../../lib/api/index.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { checkRateLimit, clientKey } from "../../../lib/api/rate-limit.ts";
import { getCurrentSpace, getSpace, isDemoSpace } from "../../spaces/index.ts";
import { IDEA_WIRE_FIELD, type ReadIdeaEvent } from "../events.ts";
import { IdeaModelError, runIdeaAgent } from "../idea-agent.ts";
import {
  IDEA_AGENT_ID,
  IDEA_FIELDS,
  IDEA_PROMPT_VERSION,
  type IdeaField,
  type IdeaProfile,
} from "../schema.ts";

const SESSION_FLAG = "SPACES_REQUIRE_SESSION";
const MAX_BODY_CHARS = 8_192;

const readIdeaBody = z.object({
  text: z.string().trim().min(1).max(4_000),
  spaceId: z.string().trim().min(1).max(80),
});

const KNOWLEDGE_KIND: Record<IdeaField, Schema<"KnowledgeItem">["kind"]> = {
  what: "brief",
  whoFor: "fact",
  stage: "note",
};

const KNOWLEDGE_TEXT: Record<IdeaField, string> = {
  what: "What it is",
  whoFor: "Who it's for",
  stage: "Stage",
};

function newId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
}

export interface PersistIdeaInput {
  spaceId: string;
  profile: IdeaProfile;
  model: string;
  steps: Schema<"AgentRun">["steps"];
  usedCredits: number;
  startedAt: string;
  endedAt: string;
}

export interface PersistIdeaResult {
  spaceId: string;
  agentRunId: string;
  knowledgeItemIds: string[];
}

/**
 * Saves one KnowledgeItem per sourced idea field (suggested, source owner,
 * evidence = the user's words) plus the idea-profile AgentRun in a transaction.
 */
export async function persistIdea(
  db: Db,
  input: PersistIdeaInput,
): Promise<PersistIdeaResult> {
  const agentRunId = newId("run");
  const now = new Date(input.endedAt);
  const items = IDEA_FIELDS.flatMap((field) => {
    const entry = input.profile[field];
    if (entry.status !== "found" || !entry.source) return [];
    return [
      {
        id: newId("kno"),
        spaceId: input.spaceId,
        kind: KNOWLEDGE_KIND[field],
        scope: "space" as const,
        scopeId: input.spaceId,
        text: `${KNOWLEDGE_TEXT[field]}: ${entry.value}`.slice(0, 2_000),
        source: "owner" as const,
        evidence: entry.source.quote.slice(0, 500),
        isPrivate: false,
        isEstimated: false,
        status: "suggested" as const,
        createdBy: { type: "agent" as const, id: IDEA_AGENT_ID, agentRunId },
      },
    ];
  });

  await db.transaction(async (tx) => {
    if (items.length > 0) {
      await tx.insert(knowledgeItems).values(items);
    }
    await tx.insert(agentRuns).values({
      id: agentRunId,
      spaceId: input.spaceId,
      agentId: IDEA_AGENT_ID,
      kind: "task",
      subject: { type: "space", id: input.spaceId },
      modelVersion: input.model,
      promptVersion: IDEA_PROMPT_VERSION,
      summary: `Read an idea and saved ${items.length} sourced fields`,
      steps: input.steps,
      usedCredits: input.usedCredits,
      outputIds: items.map((item) => item.id),
      status: "done",
      startedAt: new Date(input.startedAt),
      endedAt: now,
    });
  });

  return {
    spaceId: input.spaceId,
    agentRunId,
    knowledgeItemIds: items.map((item) => item.id),
  };
}

export async function handleReadIdea(request: Request): Promise<Response> {
  const requestId = randomUUID();
  if (requiresSession(SESSION_FLAG) && !hasSessionCookie(request)) {
    return problemResponse(
      401,
      "not_signed_in",
      "Not signed in",
      "Sign in to read an idea.",
      { requestId },
    );
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return problemResponse(
      415,
      "unsupported_media_type",
      "Unsupported media type",
      "Send JSON with text and spaceId fields.",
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
  let json: unknown;
  try {
    json = JSON.parse(bodyText);
  } catch {
    return problemResponse(
      400,
      "bad_request",
      "Invalid JSON",
      "The request body must be valid JSON.",
      { requestId },
    );
  }
  const parsed = readIdeaBody.safeParse(json);
  if (!parsed.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      "Include the text and the Space to save it to.",
      { requestId },
    );
  }
  const retryAfter = checkRateLimit(`read-idea:${clientKey(request)}`);
  if (retryAfter !== null) {
    return problemResponse(
      429,
      "rate_limited",
      "Too many reads",
      "Wait a moment before reading another idea.",
      { requestId, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const db = createDb();
  if (isDemoSpace(parsed.data.spaceId)) {
    return problemResponse(
      403,
      "forbidden",
      "Demo Space is read-only",
      "The Demo Space cannot be changed.",
      { requestId },
    );
  }
  let space: Schema<"Space"> | null = null;
  let currentSpace: Awaited<ReturnType<typeof getCurrentSpace>> = null;
  try {
    // TODO(S7): verify the caller is a Member of this Space once auth lands.
    currentSpace = await getCurrentSpace(request, db);
    space = await getSpace(db, parsed.data.spaceId);
  } catch (error) {
    console.error("[onboarding] read-idea space lookup failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not load that Space right now.",
      { requestId },
    );
  }
  if (
    !currentSpace ||
    currentSpace.id !== parsed.data.spaceId ||
    !space ||
    space.status === "deleted"
  ) {
    return problemResponse(
      404,
      "not_found",
      "Space not found",
      "No Space with that id.",
      { requestId },
    );
  }

  const spaceId = space.id;
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ReadIdeaEvent) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      const startedAt = new Date().toISOString();
      try {
        send({
          type: "step",
          step: "read_text",
          status: "done",
          label: "Read your message",
        });
        send({
          type: "step",
          step: "model",
          status: "start",
          label: "Reading your idea",
        });
        const result = await runIdeaAgent({ text: parsed.data.text });
        send({
          type: "step",
          step: "model",
          status: "done",
          label: `Idea profile read with ${result.model}`,
        });
        for (const field of IDEA_FIELDS) {
          const entry = result.profile[field];
          send({
            type: "field",
            field: IDEA_WIRE_FIELD[field],
            status: entry.status,
            value: entry.value,
            source: entry.source,
          });
        }
        for (const question of result.questions) {
          send({
            type: "question",
            id: IDEA_WIRE_FIELD[question.id],
            prompt: question.prompt,
            options: question.options,
          });
        }
        send({
          type: "step",
          step: "save",
          status: "start",
          label: "Saving to this Space",
        });
        const saved = await persistIdea(db, {
          spaceId,
          profile: result.profile,
          model: result.model,
          steps: [
            ...result.steps,
            {
              action: "Saved idea profile to the Space",
              because: "So the next step can use what you told us",
              tool: "save",
              occurredAt: new Date().toISOString(),
            },
          ],
          usedCredits: result.usedCredits,
          startedAt,
          endedAt: new Date().toISOString(),
        });
        send({
          type: "step",
          step: "save",
          status: "done",
          label: "Saved to this Space",
        });
        send({
          type: "done",
          spaceId: saved.spaceId,
          agentRunId: saved.agentRunId,
          model: result.model,
          knowledgeItemIds: saved.knowledgeItemIds,
        });
      } catch (error) {
        console.error("[onboarding] read-idea failed:", error);
        send({
          type: "step",
          step: "model",
          status: "failed",
          label: "Reading failed",
        });
        send({
          type: "error",
          code:
            error instanceof IdeaModelError ? "model_error" : "internal_error",
          message:
            error instanceof IdeaModelError
              ? "The model could not read your idea. Try again."
              : "Something went wrong while reading your idea. Try again.",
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
