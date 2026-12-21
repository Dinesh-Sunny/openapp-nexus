// Current Space resolution: the httpOnly `openapp_space` cookie is validated
// against the DB on every read, and only among the signed-in person's own
// Spaces. A missing or stale cookie falls back to their most recent Space; a
// new person gets a Space of their own the first time they need one.

import { randomUUID } from "node:crypto";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { cache } from "react";
import { createDb, type Db } from "../../../db/index.ts";
import { spaces } from "../../../db/schema/index.ts";
import type { Schema } from "../../../lib/api/index.ts";
import { DEMO_SPACE_ID, SPACE_COOKIE } from "../constants.ts";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export interface SpaceSummary {
  id: string;
  name: string;
  type: Schema<"Space">["type"];
}

/** Reads the `openapp_space` value from a Cookie header; null when absent/empty. */
export function parseSpaceCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    if (part.slice(0, eqIndex).trim() !== SPACE_COOKIE) continue;
    const raw = part.slice(eqIndex + 1).trim();
    if (!raw) return null;
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }
  return null;
}

/** Set-Cookie value for the current Space cookie. */
export function spaceCookieHeader(spaceId: string): string {
  const parts = [
    `${SPACE_COOKIE}=${encodeURIComponent(spaceId)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${COOKIE_MAX_AGE_SECONDS}`,
  ];
  if (process.env.NODE_ENV === "production") parts.push("Secure");
  return parts.join("; ");
}

/**
 * Validates the cookie's Space id against the DB; when it is missing or not a
 * live Space, returns the most recent non-demo Space (demo only if it is the
 * only one). Null when no Space exists at all.
 */
export async function resolveCurrentSpace(
  db: Db,
  preferredSpaceId: string | null,
  ownerId?: string | null,
): Promise<SpaceSummary | null> {
  // null: nobody signed in, so no Space. undefined: unscoped (scripts, tests).
  if (ownerId === null) return null;
  const columns = { id: spaces.id, name: spaces.name, type: spaces.type };
  const mine = ownerId ? eq(spaces.ownerId, ownerId) : undefined;
  if (preferredSpaceId) {
    const [match] = await db
      .select(columns)
      .from(spaces)
      .where(
        and(
          eq(spaces.id, preferredSpaceId),
          ne(spaces.status, "deleted"),
          mine,
        ),
      )
      .limit(1);
    if (match) return match;
  }
  const [recent] = await db
    .select(columns)
    .from(spaces)
    .where(and(ne(spaces.status, "deleted"), mine))
    .orderBy(
      sql`case when ${spaces.id} = ${DEMO_SPACE_ID} then 1 else 0 end`,
      desc(spaces.createdAt),
    )
    .limit(1);
  if (recent) return recent;
  if (!ownerId) return null;
  // First time this person needs a Space: make one that only they can see.
  const [created] = await db
    .insert(spaces)
    .values({
      id: `spc_${randomUUID().replaceAll("-", "").slice(0, 12)}`,
      name: "My space",
      type: "other",
      ownerId,
      agentMode: "ask_first",
      allowPromotion: false,
      status: "active",
    })
    .returning(columns);
  return created ?? null;
}

/** The signed-in person (or AI-tool API key owner) behind a request. */
const owners = new WeakMap<Request, Promise<string | null>>();
export function requestOwner(request: Request): Promise<string | null> {
  // One session lookup per request, however many handlers ask.
  let hit = owners.get(request);
  if (!hit) {
    hit = import("../../../lib/auth/server.ts")
      .then(({ sessionFor }) => sessionFor(request))
      .then((session) => session?.user.id ?? null);
    owners.set(request, hit);
  }
  return hit;
}

/** The signed-in person for a Server Component (layout, pages). */
export const cookieOwner = cache(async (): Promise<string | null> => {
  // cache(): layout and page share one session lookup per render.
  const { headers } = await import("next/headers");
  return requestOwner(
    new Request("https://openapp.local/", { headers: await headers() }),
  );
});

/** Current Space for a route handler request. */
export async function getCurrentSpace(
  request: Request,
  db: Db = createDb(),
): Promise<SpaceSummary | null> {
  return resolveCurrentSpace(
    db,
    parseSpaceCookie(request.headers.get("cookie")),
    await requestOwner(request),
  );
}

/** Current Space for a Server Component (layout, pages). */
export async function getCurrentSpaceFromCookies(
  db: Db = createDb(),
): Promise<SpaceSummary | null> {
  // Dynamic import keeps this module loadable in node --test outside Next.
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return resolveCurrentSpace(
    db,
    store.get(SPACE_COOKIE)?.value ?? null,
    await cookieOwner(),
  );
}

export async function getCurrentSpaceName(
  db: Db = createDb(),
): Promise<string> {
  try {
    const space = await getCurrentSpaceFromCookies(db);
    return space?.name ?? "Your space";
  } catch (error) {
    // Let Next's own signals (dynamic rendering, redirects) pass through.
    const { unstable_rethrow } = await import("next/navigation");
    unstable_rethrow(error);
    console.error("[spaces] could not load the current Space name:", error);
    return "Your space";
  }
}
