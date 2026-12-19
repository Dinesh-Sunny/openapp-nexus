// Postgres schema mapped from docs/api/openapi.yaml (components.schemas).
// Contract enums are stored as snake_case text; ids are the contract's prefixed text ids.
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import {
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { Schema } from "../../lib/api/index.ts";
import { createdAt, etag, updatedAt } from "./columns.ts";
import { tasks } from "./goals.ts";
import { spaces } from "./spaces.ts";

export const approvals = pgTable(
  "approvals",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    subject: jsonb("subject").$type<Schema<"Approval">["subject"]>().notNull(),
    kind: text("kind").$type<Schema<"Approval">["kind"]>().notNull(),
    what: text("what").notNull(),
    why: text("why"),
    amount: jsonb("amount").$type<Schema<"Money">>(),
    costCredits: integer("cost_credits"),
    alternatives:
      jsonb("alternatives").$type<Schema<"Approval">["alternatives"]>(),
    ifDeclined: text("if_declined"),
    actionDigest: text("action_digest"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    status: text("status")
      .$type<Schema<"Approval">["status"]>()
      .notNull()
      .default("waiting_for_you"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    decidedBy: jsonb("decided_by").$type<Schema<"Actor">>(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    consumedByRunId: text("consumed_by_run_id"),
    requestedByRunId: text("requested_by_run_id"),
    matchId: text("match_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("approvals_space_id_idx").on(table.spaceId),
    index("approvals_action_digest_idx").on(table.spaceId, table.actionDigest),
    index("approvals_expires_at_idx").on(table.expiresAt),
    index("approvals_match_id_idx").on(table.matchId),
  ],
);

export const agentRuns = pgTable(
  "agent_runs",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    agentId: text("agent_id").notNull(),
    kind: text("kind").$type<Schema<"AgentRun">["kind"]>().notNull(),
    spec: jsonb("spec").$type<Schema<"AgentRun">["spec"]>(),
    skillsUsed: jsonb("skills_used").$type<Schema<"AgentRun">["skillsUsed"]>(),
    toolsUsed: jsonb("tools_used").$type<Schema<"AgentRun">["toolsUsed"]>(),
    subject: jsonb("subject").$type<Schema<"AgentRun">["subject"]>().notNull(),
    parentRunId: text("parent_run_id").references(
      (): AnyPgColumn => agentRuns.id,
    ),
    handoffSummary: text("handoff_summary"),
    modelVersion: text("model_version").notNull(),
    promptVersion: text("prompt_version").notNull(),
    templateVersion: integer("template_version"),
    summary: text("summary"),
    // Internal spam-cap key (client IP hash/key) for resolver runs; not in the contract.
    callerKey: text("caller_key"),
    steps: jsonb("steps").$type<Schema<"AgentRun">["steps"]>(),
    citations: jsonb("citations").$type<Schema<"AgentRun">["citations"]>(),
    usedCredits: integer("used_credits"),
    outputIds: jsonb("output_ids").$type<Schema<"AgentRun">["outputIds"]>(),
    gapAtStart: jsonb("gap_at_start").$type<Schema<"Measure">>(),
    nextPlan: text("next_plan"),
    status: text("status").$type<Schema<"AgentRun">["status"]>().notNull(),
    waitingFor: jsonb("waiting_for").$type<Schema<"AgentRun">["waitingFor"]>(),
    failureClass:
      text("failure_class").$type<Schema<"AgentRun">["failureClass"]>(),
    stopState: text("stop_state").$type<Schema<"AgentRun">["stopState"]>(),
    checkpointRef: text("checkpoint_ref"),
    resumedFromRunId: text("resumed_from_run_id"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("agent_runs_space_id_idx").on(table.spaceId),
    index("agent_runs_agent_id_idx").on(table.agentId),
    index("agent_runs_parent_run_id_idx").on(table.parentRunId),
  ],
);

export const idempotencyKeys = pgTable(
  "idempotency_keys",
  {
    key: text("key").primaryKey(),
    scopeId: text("scope_id").notNull(),
    response: jsonb("response").notNull(),
    createdAt: createdAt(),
  },
  (table) => [index("idempotency_keys_scope_id_idx").on(table.scopeId)],
);

export const requests = pgTable(
  "requests",
  {
    id: text("id").primaryKey(),
    spaceId: text("space_id")
      .notNull()
      .references(() => spaces.id),
    taskId: text("task_id")
      .notNull()
      .references(() => tasks.id),
    agentId: text("agent_id").notNull(),
    what: text("what").notNull(),
    why: text("why"),
    status: text("status")
      .$type<Schema<"Request">["status"]>()
      .notNull()
      .default("open"),
    snoozedUntilOn: date("snoozed_until_on", { mode: "string" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("requests_space_id_idx").on(table.spaceId),
    index("requests_task_id_idx").on(table.taskId),
    index("requests_agent_id_idx").on(table.agentId),
  ],
);
