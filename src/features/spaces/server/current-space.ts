// Demo shell lookup: the first Space in the database names the workspace.
import { asc } from "drizzle-orm";
import { createDb, type Db } from "../../../db/index.ts";
import { spaces } from "../../../db/schema/index.ts";

/** The demo Space (first by createdAt) with its id; null when no Space exists. */
export async function getCurrentSpace(
  db: Db = createDb(),
): Promise<{ id: string; name: string } | null> {
  const [space] = await db
    .select({ id: spaces.id, name: spaces.name })
    .from(spaces)
    .orderBy(asc(spaces.createdAt))
    .limit(1);
  return space ?? null;
}

export async function getCurrentSpaceName(
  db: Db = createDb(),
): Promise<string> {
  try {
    const space = await getCurrentSpace(db);
    return space?.name ?? "Your space";
  } catch (error) {
    console.error("[spaces] could not load the current Space name:", error);
    return "Your space";
  }
}
