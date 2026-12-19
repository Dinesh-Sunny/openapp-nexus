// Postgres schema mapped from docs/api/openapi.yaml (components.schemas).
// Contract enums are stored as snake_case text; ids are the contract's prefixed text ids.
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  vector,
} from "drizzle-orm/pg-core";
import { EMBEDDING_DIMENSIONS } from "../lib/ai/models.ts";
import type { Schema } from "../lib/api/index.ts";

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
const etag = () => text("etag").notNull().default("1");
const measureValue = (name: string) =>
  numeric(name, { precision: 14, scale: 4, mode: "number" });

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

export const playbookTemplates = pgTable("playbook_templates", {
  id: text("id").primaryKey(),
  version: integer("version").notNull(),
  title: text("title").notNull(),
  method: text("method").notNull(),
  sourceStory: text("source_story"),
  industry: text("industry").$type<Schema<"PlaybookTemplate">["industry"]>(),
  costRange:
    jsonb("cost_range").$type<Schema<"PlaybookTemplate">["costRange"]>(),
  daysToResult: integer("days_to_result"),
  status: text("status")
    .$type<Schema<"PlaybookTemplate">["status"]>()
    .notNull()
    .default("draft"),
  embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  etag: etag(),
});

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
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    etag: etag(),
  },
  (table) => [
    index("approvals_space_id_idx").on(table.spaceId),
    index("approvals_action_digest_idx").on(table.spaceId, table.actionDigest),
    index("approvals_expires_at_idx").on(table.expiresAt),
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

// The contract has no Provider schema yet (only ProviderAssignee and provider_note references).
export const providers = pgTable("providers", {
  id: text("id").primaryKey(),
  embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  etag: etag(),
});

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
