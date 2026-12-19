// Postgres schema mapped from docs/api/openapi.yaml (components.schemas).
// Contract enums are stored as snake_case text; ids are the contract's prefixed text ids.
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  vector,
} from "drizzle-orm/pg-core";
import { EMBEDDING_DIMENSIONS } from "../../lib/ai/models.ts";
import type { Schema } from "../../lib/api/index.ts";
import { createdAt, etag, measureValue, updatedAt } from "./columns.ts";
import { spaces } from "./spaces.ts";

export const goals = pgTable(
  "goals",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    title: text("title").notNull(),
    targetUnit: text("target_unit").notNull(),
    targetValue: measureValue("target_value").notNull(),
    baselineUnit: text("baseline_unit"),
    baselineValue: measureValue("baseline_value"),
    progressUnit: text("progress_unit"),
    progressValue: measureValue("progress_value"),
    dueOn: date("due_on", { mode: "string" }).notNull(),
    isInFocus: boolean("is_in_focus").notNull().default(false),
    status: text("status")
      .$type<Schema<"Goal">["status"]>()
      .notNull()
      .default("planned"),
    lastCheckInAt: timestamp("last_check_in_at", { withTimezone: true }),
    checkInEvery: text("check_in_every")
      .$type<Schema<"Goal">["checkInEvery"]>()
      .default("weekly"),
    maxCheckIns: integer("max_check_ins").default(12),
    noProgressCheckIns: integer("no_progress_check_ins").default(3),
    maxCreditsPerCheckIn: integer("max_credits_per_check_in").default(60),
    stopReason: text("stop_reason").$type<Schema<"Goal">["stopReason"]>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [index("goals_space_id_idx").on(table.spaceId)],
);

export const playbookTemplates = pgTable(
  "playbook_templates",
  {
    id: text("id").primaryKey(),
    version: integer("version").notNull(),
    title: text("title").notNull(),
    method: text("method").notNull(),
    sourceStory: text("source_story"),
    businessName: text("business_name"),
    owner: text("owner"),
    result: text("result"),
    sourceUrl: text("source_url"),
    sourceQuote: text("source_quote"),
    tags: jsonb("tags").$type<string[]>(),
    industry: text("industry").$type<Schema<"PlaybookTemplate">["industry"]>(),
    costRange:
      jsonb("cost_range").$type<Schema<"PlaybookTemplate">["costRange"]>(),
    daysToResult: integer("days_to_result"),
    status: text("status")
      .$type<Schema<"PlaybookTemplate">["status"]>()
      .notNull()
      .default("draft"),
    embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }),
    embeddingModel: text("embedding_model"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("playbook_templates_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
  ],
);

export const playbooks = pgTable(
  "playbooks",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    goalId: text("goal_id")
      .notNull()
      .references(() => goals.id),
    templateId: text("template_id").references(() => playbookTemplates.id),
    templateVersion: integer("template_version"),
    title: text("title").notNull(),
    whyItFits: text("why_it_fits"),
    priority: integer("priority").notNull(),
    costEstimate: jsonb("cost_estimate").$type<Schema<"Money">>(),
    status: text("status")
      .$type<Schema<"Playbook">["status"]>()
      .notNull()
      .default("idea"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("playbooks_space_id_idx").on(table.spaceId),
    index("playbooks_goal_id_idx").on(table.goalId),
    index("playbooks_template_id_idx").on(table.templateId),
  ],
);

export const tasks = pgTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    playbookId: text("playbook_id")
      .notNull()
      .references(() => playbooks.id),
    title: text("title").notNull(),
    type: text("type").notNull(),
    brief: text("brief"),
    channel: text("channel"),
    checklist: jsonb("checklist").$type<Schema<"Task">["checklist"]>(),
    assignee: jsonb("assignee").$type<Schema<"Task">["assignee"]>().notNull(),
    dueAt: timestamp("due_at", { withTimezone: true }),
    priceAllIn: jsonb("price_all_in").$type<Schema<"Money">>(),
    estimatedCredits: integer("estimated_credits"),
    isPaid: boolean("is_paid").notNull().default(false),
    requiresApproval: boolean("requires_approval").notNull().default(false),
    status: text("status")
      .$type<Schema<"Task">["status"]>()
      .notNull()
      .default("planned"),
    blockedReason:
      jsonb("blocked_reason").$type<Schema<"Task">["blockedReason"]>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("tasks_space_id_idx").on(table.spaceId),
    index("tasks_playbook_id_idx").on(table.playbookId),
  ],
);

export const dependencies = pgTable(
  "dependencies",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    waiterType: text("waiter_type")
      .$type<Schema<"Dependency">["waiterType"]>()
      .notNull(),
    waiterId: text("waiter_id").notNull(),
    waitsForTaskId: text("waits_for_task_id")
      .notNull()
      .references(() => tasks.id),
    reason: text("reason"),
    status: text("status")
      .$type<Schema<"Dependency">["status"]>()
      .notNull()
      .default("proposed"),
    createdBy: jsonb("created_by").$type<Schema<"Actor">>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("dependencies_space_id_idx").on(table.spaceId),
    index("dependencies_waiter_idx").on(table.waiterType, table.waiterId),
    index("dependencies_waits_for_task_id_idx").on(table.waitsForTaskId),
  ],
);
