// Personal API keys for AI tools. A key belongs to one person and one Space;
// only its SHA-256 hash is stored. Keys look like oa_<32 random chars>.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import type { Db } from "../db/index.ts";
import { apiKeys } from "../db/schema/keys.ts";
import { spaces } from "../db/schema/spaces.ts";
import type { Schema } from "./api/index.ts";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

export function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

function newKey(): string {
  const bytes = randomBytes(32);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return `oa_${out}`;
}

export class KeyError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function spaceName(db: Db, id: string | null) {
  if (!id) return undefined;
  const [s] = await db
    .select({ name: spaces.name })
    .from(spaces)
    .where(eq(spaces.id, id))
    .limit(1);
  return s?.name;
}

export async function listKeys(
  db: Db,
  userId: string,
): Promise<Schema<"ApiKey">[]> {
  const rows = await db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.userId, userId), isNull(apiKeys.revokedAt)))
    .orderBy(desc(apiKeys.createdAt));
  return Promise.all(
    rows.map(async (k) => {
      const name = await spaceName(db, k.spaceId);
      return {
        id: k.id,
        name: k.name,
        prefix: k.prefix,
        ...(k.spaceId ? { spaceId: k.spaceId } : {}),
        ...(name ? { spaceName: name } : {}),
        ...(k.lastUsedAt ? { lastUsedAt: k.lastUsedAt.toISOString() } : {}),
        createdAt: k.createdAt.toISOString(),
      };
    }),
  );
}

/** Creates a key for the Space you're in; claims the Space if nobody owns it. */
export async function createKey(
  db: Db,
  userId: string,
  spaceId: string | null,
  name: string,
): Promise<Schema<"ApiKeyCreated">> {
  if (spaceId) {
    const [s] = await db
      .select({ ownerId: spaces.ownerId })
      .from(spaces)
      .where(eq(spaces.id, spaceId))
      .limit(1);
    if (!s) throw new KeyError(404, "That Space no longer exists.");
    if (s.ownerId && s.ownerId !== userId)
      throw new KeyError(403, "This Space belongs to someone else.");
    if (!s.ownerId)
      await db
        .update(spaces)
        .set({ ownerId: userId })
        .where(eq(spaces.id, spaceId));
  }
  const key = newKey();
  const [row] = await db
    .insert(apiKeys)
    .values({
      id: `key_${randomUUID().replaceAll("-", "").slice(0, 12)}`,
      userId,
      spaceId,
      name: name.trim().slice(0, 60),
      prefix: key.slice(0, 10),
      hash: hashKey(key),
    })
    .returning();
  if (!row) throw new KeyError(500, "Could not create the key.");
  const sName = await spaceName(db, spaceId);
  return {
    id: row.id,
    name: row.name,
    prefix: row.prefix,
    ...(spaceId ? { spaceId } : {}),
    ...(sName ? { spaceName: sName } : {}),
    createdAt: row.createdAt.toISOString(),
    key,
  };
}

export async function revokeKey(db: Db, userId: string, id: string) {
  const [row] = await db
    .update(apiKeys)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(apiKeys.id, id),
        eq(apiKeys.userId, userId),
        isNull(apiKeys.revokedAt),
      ),
    )
    .returning({ id: apiKeys.id });
  if (!row) throw new KeyError(404, "No key with that id.");
}

export type KeyIdentity = {
  userId: string;
  spaceId: string | null;
  keyId: string;
};

/** Checks `Authorization: Bearer oa_...`; null when missing, revoked or wrong. */
export async function identityFromKey(
  db: Db,
  request: Request,
): Promise<KeyIdentity | null> {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(oa_[A-Za-z0-9]{20,})$/.exec(header.trim());
  if (!match?.[1]) return null;
  const [row] = await db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.hash, hashKey(match[1])), isNull(apiKeys.revokedAt)))
    .limit(1);
  if (!row) return null;
  // Remember use, at most once a minute.
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 60_000)
    await db
      .update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.id, row.id));
  return { userId: row.userId, spaceId: row.spaceId, keyId: row.id };
}
