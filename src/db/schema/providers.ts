// Postgres schema mapped from docs/api/openapi.yaml (components.schemas).
// Contract enums are stored as snake_case text; ids are the contract's prefixed text ids.
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  uniqueIndex,
  vector,
} from "drizzle-orm/pg-core";
import { EMBEDDING_DIMENSIONS } from "../../lib/ai/models.ts";
import type { Schema } from "../../lib/api/index.ts";
import { createdAt, etag, updatedAt } from "./columns.ts";
import { tasks } from "./goals.ts";
import { spaces } from "./spaces.ts";

export const providers = pgTable(
  "providers",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull().default(""),
    location: text("location").notNull().default(""),
    niches: jsonb("niches").$type<string[]>().notNull().default([]),
    platforms: jsonb("platforms").$type<string[]>().notNull().default([]),
    rate: jsonb("rate")
      .$type<Schema<"Provider">["rate"]>()
      .notNull()
      .default({ amount: 0, currency: "GBP" }),
    verified: boolean("verified").notNull().default(false),
    rating: numeric("rating", { precision: 3, scale: 2, mode: "number" }),
    completedJobs: integer("completed_jobs"),
    avatarUrl: text("avatar_url"),
    bio: text("bio").notNull().default(""),
    isDemo: boolean("is_demo").notNull().default(false),
    status: text("status")
      .$type<Schema<"Provider">["status"]>()
      .notNull()
      .default("active"),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }),
    embeddingModel: text("embedding_model"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("providers_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
    index("providers_embedding_model_idx").on(table.embeddingModel),
  ],
);

export const matches = pgTable(
  "matches",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    providerId: text("provider_id")
      .notNull()
      .references(() => providers.id),
    rank: integer("rank").notNull(),
    fitReasons: jsonb("fit_reasons").$type<string[]>().notNull(),
    suggestedAngle: text("suggested_angle").notNull(),
    status: text("status")
      .$type<Schema<"TaskMatch">["status"]>()
      .notNull()
      .default("proposed"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("matches_space_id_idx").on(table.spaceId),
    index("matches_task_id_idx").on(table.taskId),
    index("matches_provider_id_idx").on(table.providerId),
    uniqueIndex("matches_task_provider_idx").on(table.taskId, table.providerId),
  ],
);
