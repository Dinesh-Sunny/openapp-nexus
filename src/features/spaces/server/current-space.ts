// Demo shell lookup: the first Space in the database names the workspace.
import { asc } from "drizzle-orm";
import { createDb, type Db } from "../../../db/index.ts";
import { spaces } from "../../../db/schema/index.ts";

export async function getCurrentSpaceName(
  db: Db = createDb(),
): Promise<string> {
  try {
    const [space] = await db
      .select({ name: spaces.name })
      .from(spaces)
      .orderBy(asc(spaces.createdAt))
      .limit(1);
    return space?.name ?? "Your space";
  } catch (error) {
    console.error("[spaces] could not load the current Space name:", error);
    return "Your space";
  }
}
