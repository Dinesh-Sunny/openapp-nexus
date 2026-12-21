// The fit profile on the server, per signed-in person (also read by the MCP
// tools). Before sign-in it lives in the browser.
import { eq } from "drizzle-orm";
import type { Db } from "../db/index.ts";
import { fitProfiles } from "../db/schema/keys.ts";
import type { Schema } from "./api/index.ts";

type FitProfile = Schema<"FitProfile">;
export const EMPTY_PROFILE: FitProfile = { facts: {}, rules: [] };

export async function readFitProfile(
  db: Db,
  userId: string,
): Promise<FitProfile | null> {
  const [row] = await db
    .select({ profile: fitProfiles.profile })
    .from(fitProfiles)
    .where(eq(fitProfiles.userId, userId))
    .limit(1);
  return row?.profile ?? null;
}

export async function writeFitProfile(
  db: Db,
  userId: string,
  profile: FitProfile,
) {
  const clean: FitProfile = {
    ...profile,
    facts: profile.facts ?? {},
    rules: (profile.rules ?? []).slice(0, 50),
    updatedAt: new Date().toISOString(),
  };
  await db
    .insert(fitProfiles)
    .values({ userId, profile: clean })
    .onConflictDoUpdate({
      target: fitProfiles.userId,
      set: { profile: clean, updatedAt: new Date() },
    });
  return clean;
}
