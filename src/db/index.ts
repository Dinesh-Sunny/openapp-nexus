import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.ts";

function makeDb(url: string) {
  const client = postgres(url);
  return drizzle(client, { schema });
}

export type Db = ReturnType<typeof makeDb>;

const pools = new Map<string, Db>();

/** Pooled connection for the app (Neon in production); one pool per URL per process. */
export function createDb(url = process.env.DATABASE_URL): Db {
  if (!url) throw new Error("DATABASE_URL is required");
  const existing = pools.get(url);
  if (existing) return existing;
  const db = makeDb(url);
  pools.set(url, db);
  return db;
}

/** Ends the pooled connection for a URL (tests and graceful shutdown). */
export async function closeDb(url = process.env.DATABASE_URL): Promise<void> {
  if (!url) return;
  const db = pools.get(url);
  if (!db) return;
  pools.delete(url);
  await db.$client.end();
}

export { schema };
