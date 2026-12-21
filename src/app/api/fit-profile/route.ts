// Fit profile for the signed-in person. The browser keeps it before sign-in
// (stubs/resources/fit-profile.ts) and hands it over on first sign-in.
import { z } from "zod";
import { createDb } from "@/db/index";
import type { Schema } from "@/lib/api/index";
import { problemResponse } from "@/lib/api/problem";
import { sessionFor } from "@/lib/auth/server";
import {
  EMPTY_PROFILE,
  readFitProfile,
  writeFitProfile,
} from "@/lib/fit-profile-store";

export const dynamic = "force-dynamic";

const unauthorized = () =>
  problemResponse(
    401,
    "unauthorized",
    "Sign in first",
    "Sign in to keep your Profile.",
    {
      requestId: crypto.randomUUID(),
    },
  );

export async function GET(request: Request): Promise<Response> {
  const session = await sessionFor(request);
  if (!session) return unauthorized();
  const profile = await readFitProfile(createDb(), session.user.id);
  return Response.json(profile ?? EMPTY_PROFILE, {
    headers: profile ? {} : { "x-openapp-empty": "1" },
  });
}

const body = z
  .object({
    facts: z.record(z.string(), z.unknown()).default({}),
    rules: z.array(z.record(z.string(), z.unknown())).max(50).default([]),
    about: z.string().max(2000).optional(),
  })
  .passthrough();

export async function PUT(request: Request): Promise<Response> {
  const session = await sessionFor(request);
  if (!session) return unauthorized();
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return problemResponse(
      422,
      "unprocessable",
      "Check the Profile",
      "That profile isn't valid.",
      {
        requestId: crypto.randomUUID(),
      },
    );
  const saved = await writeFitProfile(
    createDb(),
    session.user.id,
    parsed.data as unknown as Schema<"FitProfile">,
  );
  return Response.json(saved);
}
