// Postgres schema mapped from docs/api/openapi.yaml (components.schemas).
// Contract enums are stored as snake_case text; ids are the contract's prefixed text ids.
import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { Schema } from "../../lib/api/index.ts";
import { agentRuns } from "./runs.ts";
import { spaces } from "./spaces.ts";

export const events = pgTable(
  "events",
  {
    id: text("id").primaryKey(),
    type: text("type").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    subject: jsonb("subject").$type<Schema<"Event">["subject"]>().notNull(),
    status: text("status"),
    agentRunId: text("agent_run_id").references(() => agentRuns.id),
  },
  (table) => [
    index("events_space_id_idx").on(table.spaceId),
    index("events_agent_run_id_idx").on(table.agentRunId),
    index("events_occurred_at_idx").on(table.occurredAt),
  ],
);
