// Postgres schema mapped from docs/api/openapi.yaml (components.schemas).
// Contract enums are stored as snake_case text; ids are the contract's prefixed text ids.
import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { Schema } from "../../lib/api/index.ts";
import { createdAt, etag, updatedAt } from "./columns.ts";

export const spaces = pgTable("spaces", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").$type<Schema<"Space">["type"]>().notNull(),
  location: text("location"),
  website: text("website"),
  openingHours: jsonb("opening_hours").$type<Schema<"Space">["openingHours"]>(),
  monthlyBudget: jsonb("monthly_budget").$type<Schema<"Money">>(),
  agentMode: text("agent_mode").$type<Schema<"Space">["agentMode"]>().notNull(),
  allowPromotion: boolean("allow_promotion").notNull().default(false),
  // Who owns it once signed in; null for Spaces made before sign-in.
  ownerId: text("owner_id"),
  status: text("status")
    .$type<Schema<"Space">["status"]>()
    .notNull()
    .default("active"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  etag: etag(),
});

export const knowledgeItems = pgTable(
  "knowledge_items",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id").references(() => spaces.id),
    kind: text("kind").$type<Schema<"KnowledgeItem">["kind"]>().notNull(),
    scope: text("scope").$type<Schema<"KnowledgeItem">["scope"]>().notNull(),
    scopeId: text("scope_id"),
    text: text("text").notNull(),
    source: text("source").$type<Schema<"KnowledgeItem">["source"]>(),
    evidence: text("evidence"),
    isPrivate: boolean("is_private").notNull().default(false),
    isEstimated: boolean("is_estimated"),
    status: text("status")
      .$type<Schema<"KnowledgeItem">["status"]>()
      .notNull()
      .default("suggested"),
    pinnedTo: jsonb("pinned_to").$type<Schema<"KnowledgeItem">["pinnedTo"]>(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdBy: jsonb("created_by").$type<Schema<"Actor">>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("knowledge_items_space_id_idx").on(table.spaceId),
    index("knowledge_items_scope_idx").on(table.scope, table.scopeId),
  ],
);
