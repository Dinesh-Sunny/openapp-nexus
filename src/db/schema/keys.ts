// Personal API keys for AI tools (MCP) and the fit profile kept per person.
// Keys are stored only as a SHA-256 hash; the full key is shown once.
import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { Schema } from "../../lib/api/index.ts";
import { user } from "./auth.ts";
import { spaces } from "./spaces.ts";

export const apiKeys = pgTable(
  "api_keys",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** The Space the key works in (goals, tasks). */
    spaceId: text("space_id").references(() => spaces.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    /** First characters, shown so people can tell keys apart. */
    prefix: text("prefix").notNull(),
    hash: text("hash").notNull().unique(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("api_keys_user_idx").on(t.userId)],
);

export const fitProfiles = pgTable("fit_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  profile: jsonb("profile").$type<Schema<"FitProfile">>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
