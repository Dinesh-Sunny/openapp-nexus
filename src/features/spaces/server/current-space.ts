// Current Space resolution: the httpOnly `openapp_space` cookie is validated
// against the DB on every read; a missing or stale cookie falls back to the
// most recent real Space (the seeded Demo Space is never preferred over one).
import { and, desc, eq, ne, sql } from "drizzle-orm";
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
): Promise<SpaceSummary | null> {
  const columns = { id: spaces.id, name: spaces.name, type: spaces.type };
  if (preferredSpaceId) {
    const [match] = await db
      .select(columns)
      .from(spaces)
      .where(and(eq(spaces.id, preferredSpaceId), ne(spaces.status, "deleted")))
      .limit(1);
    if (match) return match;
  }
  const [recent] = await db
    .select(columns)
    .from(spaces)
    .where(ne(spaces.status, "deleted"))
    .orderBy(
      sql`case when ${spaces.id} = ${DEMO_SPACE_ID} then 1 else 0 end`,
      desc(spaces.createdAt),
    )
    .limit(1);
  return recent ?? null;
}

/** Current Space for a route handler request. */
export async function getCurrentSpace(
  request: Request,
  db: Db = createDb(),
): Promise<SpaceSummary | null> {
  return resolveCurrentSpace(
    db,
    parseSpaceCookie(request.headers.get("cookie")),
  );
}

/** Current Space for a Server Component (layout, pages). */
export async function getCurrentSpaceFromCookies(
  db: Db = createDb(),
): Promise<SpaceSummary | null> {
  // Dynamic import keeps this module loadable in node --test outside Next.
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return resolveCurrentSpace(db, store.get(SPACE_COOKIE)?.value ?? null);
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
