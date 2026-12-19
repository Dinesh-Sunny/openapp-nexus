// Postgres schema mapped from docs/api/openapi.yaml (components.schemas).
// Contract enums are stored as snake_case text; ids are the contract's prefixed text ids.
import {
  boolean,
  date,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { Schema } from "../../lib/api/index.ts";
import { createdAt, etag, measureValue, updatedAt } from "./columns.ts";
import { goals, tasks } from "./goals.ts";
import { approvals } from "./runs.ts";
import { spaces } from "./spaces.ts";

export const outputs = pgTable(
  "outputs",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    kind: text("kind").$type<Schema<"Output">["kind"]>().notNull(),
    text: text("text"),
    caption: text("caption"),
    assetIds: jsonb("asset_ids").$type<Schema<"Output">["assetIds"]>(),
    deliveredBy: jsonb("delivered_by")
      .$type<Schema<"Output">["deliveredBy"]>()
      .notNull(),
    citations: jsonb("citations").$type<Schema<"Output">["citations"]>(),
    price: jsonb("price").$type<Schema<"Money">>(),
    payApprovalId: text("pay_approval_id").references(() => approvals.id),
    status: text("status").$type<Schema<"Output">["status"]>().notNull(),
    url: text("url"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("outputs_space_id_idx").on(table.spaceId),
    index("outputs_task_id_idx").on(table.taskId),
    index("outputs_pay_approval_id_idx").on(table.payApprovalId),
  ],
);

export const results = pgTable(
  "results",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    goalId: text("goal_id")
      .notNull()
      .references(() => goals.id),
    whatChanged: text("what_changed"),
    measureUnit: text("measure_unit").notNull(),
    measureValue: measureValue("measure_value").notNull(),
    isEstimated: boolean("is_estimated").notNull(),
    source: text("source").$type<Schema<"Result">["source"]>().notNull(),
    periodStart: date("period_start", { mode: "string" }).notNull(),
    periodEnd: date("period_end", { mode: "string" }).notNull(),
    causedByOutputIds: jsonb("caused_by_output_ids").$type<
      Schema<"Result">["causedByOutputIds"]
    >(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("results_space_id_idx").on(table.spaceId),
    index("results_goal_id_idx").on(table.goalId),
  ],
);
