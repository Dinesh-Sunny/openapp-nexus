// Route handlers for the Get hired marketplace. Every operation needs a
// signed-in person; inputs are checked with zod before they reach the
// database.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createDb } from "../../../db/index.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { checkRateLimit, clientKey } from "../../../lib/api/rate-limit.ts";
import { sessionFor } from "../../../lib/auth/server.ts";
import * as svc from "./service.ts";

const money = z.object({
  amount: z.number().int().positive().max(100_000_000),
  currency: z.string().length(3),
});
const format = z.enum(["online", "in_person", "hybrid"]);

const schemas = {
  talent: z.object({
    name: z.string().trim().min(1).max(80),
    headline: z.string().trim().min(1).max(120),
    location: z.string().trim().max(80).optional(),
    bio: z.string().trim().max(1000).optional(),
    skills: z.array(z.string().trim().min(1).max(40)).max(12),
    rate: money.optional(),
    rateUnit: z.enum(["hour", "day", "project"]).optional(),
    available: z.boolean(),
    format: format.optional(),
  }),
  job: z.object({
    title: z.string().trim().min(1).max(120),
    brief: z.string().trim().min(1).max(2000),
    businessName: z.string().trim().min(1).max(80),
    location: z.string().trim().max(80).optional(),
    category: z.string().trim().max(60).optional(),
    skills: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
    price: money,
    format: format.optional(),
    dueAt: z.iso.datetime().optional(),
  }),
  start: z
    .object({
      talentId: z.string().max(64).optional(),
      jobId: z.string().max(64).optional(),
      text: z.string().trim().max(2000).optional(),
    })
    .refine((v) => v.talentId || v.jobId, "Pick a person or a job."),
  message: z.object({ text: z.string().trim().min(1).max(2000) }),
  offer: z.object({
    talentId: z.string().max(64),
    title: z.string().trim().min(1).max(120),
    brief: z.string().trim().max(2000).optional(),
    price: money,
    dueOn: z.iso.date().optional(),
  }),
  decision: z.object({ decision: z.enum(["accept", "decline"]) }),
  apply: z.object({ note: z.string().trim().max(1000).optional() }),
};

type Handler = (ctx: {
  db: ReturnType<typeof createDb>;
  me: string;
  request: Request;
}) => Promise<unknown>;

async function run(
  request: Request,
  work: Handler,
  status = 200,
): Promise<Response> {
  const requestId = randomUUID();
  const session = await sessionFor(request);
  if (!session)
    return problemResponse(
      401,
      "unauthorized",
      "Sign in first",
      "Sign in to use Get hired.",
      { requestId },
    );
  if (request.method !== "GET") {
    const retry = checkRateLimit(`market:${clientKey(request)}`);
    if (retry !== null)
      return problemResponse(
        429,
        "rate_limited",
        "Slow down",
        "Wait a moment and try again.",
        {
          requestId,
          headers: { "Retry-After": String(retry) },
        },
      );
  }
  try {
    const body = await work({ db: createDb(), me: session.user.id, request });
    return Response.json(body, {
      status,
      headers: { "Request-Id": requestId },
    });
  } catch (error) {
    if (error instanceof svc.MarketError)
      return problemResponse(
        error.status,
        error.status === 404
          ? "not_found"
          : error.status === 409
            ? "conflict"
            : "bad_request",
        error.status === 404 ? "Not found" : "Can't do that",
        error.message,
        { requestId },
      );
    if (error instanceof z.ZodError)
      return problemResponse(
        400,
        "bad_request",
        "Check the details",
        error.issues[0]?.message ?? "Invalid input.",
        { requestId },
      );
    console.warn(
      `[market] failed (${requestId})`,
      (error as Error).message?.slice(0, 200),
    );
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "Try again in a moment.",
      { requestId },
    );
  }
}

const json = async (request: Request) => request.json().catch(() => ({}));
const page = (items: unknown[]) => ({ items });

export const market = {
  listTalent: (r: Request) =>
    run(r, async ({ db }) =>
      page(
        await svc.listTalent(
          db,
          new URL(r.url).searchParams.get("q") ?? undefined,
        ),
      ),
    ),
  getTalent: (r: Request, id: string) =>
    run(r, ({ db }) => svc.getTalent(db, id)),
  getMyTalent: (r: Request) => run(r, ({ db, me }) => svc.myTalent(db, me)),
  saveMyTalent: (r: Request) =>
    run(r, async ({ db, me }) =>
      svc.saveMyTalent(db, me, schemas.talent.parse(await json(r))),
    ),
  listJobs: (r: Request) =>
    run(r, async ({ db, me }) =>
      page(
        await svc.listJobs(
          db,
          me,
          new URL(r.url).searchParams.get("status") ?? undefined,
        ),
      ),
    ),
  postJob: (r: Request) =>
    run(
      r,
      async ({ db, me }) =>
        svc.postJob(db, me, schemas.job.parse(await json(r))),
      201,
    ),
  getJob: (r: Request, id: string) =>
    run(r, ({ db, me }) => svc.getJob(db, me, id)),
  apply: (r: Request, id: string) =>
    run(
      r,
      async ({ db, me }) =>
        svc.applyToJob(db, me, id, schemas.apply.parse(await json(r)).note),
      201,
    ),
  listApplications: (r: Request, id: string) =>
    run(r, async ({ db, me }) => page(await svc.listApplications(db, me, id))),
  respondToApplication: (r: Request, jobId: string, appId: string) =>
    run(r, async ({ db, me }) =>
      svc.respondToApplication(
        db,
        me,
        jobId,
        appId,
        schemas.decision.parse(await json(r)).decision,
      ),
    ),
  listConversations: (r: Request) =>
    run(r, async ({ db, me }) => page(await svc.listConversations(db, me))),
  startConversation: (r: Request) =>
    run(
      r,
      async ({ db, me }) =>
        svc.startConversation(db, me, schemas.start.parse(await json(r))),
      201,
    ),
  getConversation: (r: Request, id: string) =>
    run(r, ({ db, me }) => svc.getConversation(db, me, id)),
  sendMessage: (r: Request, id: string) =>
    run(
      r,
      async ({ db, me }) =>
        svc.sendMessage(db, me, id, schemas.message.parse(await json(r)).text),
      201,
    ),
  listOffers: (r: Request) =>
    run(r, async ({ db, me }) => page(await svc.listOffers(db, me))),
  createOffer: (r: Request) =>
    run(
      r,
      async ({ db, me }) =>
        svc.createOffer(db, me, schemas.offer.parse(await json(r))),
      201,
    ),
  respondToOffer: (r: Request, id: string) =>
    run(r, async ({ db, me }) =>
      svc.respondToOffer(
        db,
        me,
        id,
        schemas.decision.parse(await json(r)).decision,
      ),
    ),
};
