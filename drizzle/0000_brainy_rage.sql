CREATE EXTENSION IF NOT EXISTS vector;
--> statement-breakpoint
CREATE TABLE "agent_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"agent_id" text NOT NULL,
	"kind" text NOT NULL,
	"spec" jsonb,
	"skills_used" jsonb,
	"tools_used" jsonb,
	"subject" jsonb NOT NULL,
	"parent_run_id" text,
	"handoff_summary" text,
	"model_version" text NOT NULL,
	"prompt_version" text NOT NULL,
	"template_version" integer,
	"summary" text,
	"steps" jsonb,
	"citations" jsonb,
	"used_credits" integer,
	"output_ids" jsonb,
	"gap_at_start" jsonb,
	"next_plan" text,
	"status" text NOT NULL,
	"waiting_for" jsonb,
	"failure_class" text,
	"stop_state" text,
	"checkpoint_ref" text,
	"resumed_from_run_id" text,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "approvals" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"subject" jsonb NOT NULL,
	"kind" text NOT NULL,
	"what" text NOT NULL,
	"why" text,
	"amount" jsonb,
	"cost_credits" integer,
	"alternatives" jsonb,
	"if_declined" text,
	"action_digest" text,
	"expires_at" timestamp with time zone NOT NULL,
	"status" text DEFAULT 'waiting_for_you' NOT NULL,
	"decided_at" timestamp with time zone,
	"decided_by" jsonb,
	"consumed_at" timestamp with time zone,
	"consumed_by_run_id" text,
	"requested_by_run_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dependencies" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"waiter_type" text NOT NULL,
	"waiter_id" text NOT NULL,
	"waits_for_task_id" text NOT NULL,
	"reason" text,
	"status" text DEFAULT 'proposed' NOT NULL,
	"created_by" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL,
	"space_id" text NOT NULL,
	"subject" jsonb NOT NULL,
	"status" text,
	"agent_run_id" text
);
--> statement-breakpoint
CREATE TABLE "goals" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"title" text NOT NULL,
	"target_unit" text NOT NULL,
	"target_value" numeric(14, 4) NOT NULL,
	"baseline_unit" text,
	"baseline_value" numeric(14, 4),
	"progress_unit" text,
	"progress_value" numeric(14, 4),
	"due_on" date NOT NULL,
	"is_in_focus" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'planned' NOT NULL,
	"last_check_in_at" timestamp with time zone,
	"check_in_every" text DEFAULT 'weekly',
	"max_check_ins" integer DEFAULT 12,
	"no_progress_check_ins" integer DEFAULT 3,
	"max_credits_per_check_in" integer DEFAULT 60,
	"stop_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "knowledge_items" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text,
	"kind" text NOT NULL,
	"scope" text NOT NULL,
	"scope_id" text,
	"text" text NOT NULL,
	"source" text,
	"evidence" text,
	"is_private" boolean DEFAULT false NOT NULL,
	"is_estimated" boolean,
	"status" text DEFAULT 'suggested' NOT NULL,
	"pinned_to" jsonb,
	"expires_at" timestamp with time zone,
	"created_by" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "outputs" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"task_id" text NOT NULL,
	"kind" text NOT NULL,
	"text" text,
	"caption" text,
	"asset_ids" jsonb,
	"delivered_by" jsonb NOT NULL,
	"citations" jsonb,
	"price" jsonb,
	"pay_approval_id" text,
	"status" text NOT NULL,
	"url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "playbook_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"version" integer NOT NULL,
	"title" text NOT NULL,
	"method" text NOT NULL,
	"source_story" text,
	"industry" text,
	"cost_range" jsonb,
	"days_to_result" integer,
	"status" text DEFAULT 'draft' NOT NULL,
	"embedding" vector(768),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "playbooks" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"goal_id" text NOT NULL,
	"template_id" text,
	"template_version" integer,
	"title" text NOT NULL,
	"why_it_fits" text,
	"priority" integer NOT NULL,
	"cost_estimate" jsonb,
	"status" text DEFAULT 'idea' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "providers" (
	"id" text PRIMARY KEY NOT NULL,
	"embedding" vector(768),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "requests" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"task_id" text NOT NULL,
	"agent_id" text NOT NULL,
	"what" text NOT NULL,
	"why" text,
	"status" text DEFAULT 'open' NOT NULL,
	"snoozed_until_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "results" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"goal_id" text NOT NULL,
	"what_changed" text,
	"measure_unit" text NOT NULL,
	"measure_value" numeric(14, 4) NOT NULL,
	"is_estimated" boolean NOT NULL,
	"source" text NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"caused_by_output_ids" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "spaces" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"location" text,
	"website" text,
	"opening_hours" jsonb,
	"monthly_budget" jsonb,
	"agent_mode" text NOT NULL,
	"allow_promotion" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"playbook_id" text NOT NULL,
	"title" text NOT NULL,
	"type" text NOT NULL,
	"checklist" jsonb,
	"assignee" jsonb NOT NULL,
	"due_at" timestamp with time zone,
	"price_all_in" jsonb,
	"estimated_credits" integer,
	"is_paid" boolean DEFAULT false NOT NULL,
	"requires_approval" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'planned' NOT NULL,
	"blocked_reason" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agent_runs" ADD CONSTRAINT "agent_runs_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agent_runs" ADD CONSTRAINT "agent_runs_parent_run_id_agent_runs_id_fk" FOREIGN KEY ("parent_run_id") REFERENCES "public"."agent_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dependencies" ADD CONSTRAINT "dependencies_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dependencies" ADD CONSTRAINT "dependencies_waits_for_task_id_tasks_id_fk" FOREIGN KEY ("waits_for_task_id") REFERENCES "public"."tasks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_agent_run_id_agent_runs_id_fk" FOREIGN KEY ("agent_run_id") REFERENCES "public"."agent_runs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "knowledge_items" ADD CONSTRAINT "knowledge_items_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outputs" ADD CONSTRAINT "outputs_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outputs" ADD CONSTRAINT "outputs_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outputs" ADD CONSTRAINT "outputs_pay_approval_id_approvals_id_fk" FOREIGN KEY ("pay_approval_id") REFERENCES "public"."approvals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbooks" ADD CONSTRAINT "playbooks_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbooks" ADD CONSTRAINT "playbooks_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "playbooks" ADD CONSTRAINT "playbooks_template_id_playbook_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."playbook_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "results" ADD CONSTRAINT "results_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "results" ADD CONSTRAINT "results_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_playbook_id_playbooks_id_fk" FOREIGN KEY ("playbook_id") REFERENCES "public"."playbooks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "agent_runs_space_id_idx" ON "agent_runs" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "agent_runs_agent_id_idx" ON "agent_runs" USING btree ("agent_id");--> statement-breakpoint
CREATE INDEX "agent_runs_parent_run_id_idx" ON "agent_runs" USING btree ("parent_run_id");--> statement-breakpoint
CREATE INDEX "approvals_space_id_idx" ON "approvals" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "approvals_action_digest_idx" ON "approvals" USING btree ("space_id","action_digest");--> statement-breakpoint
CREATE INDEX "approvals_expires_at_idx" ON "approvals" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "dependencies_space_id_idx" ON "dependencies" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "dependencies_waiter_idx" ON "dependencies" USING btree ("waiter_type","waiter_id");--> statement-breakpoint
CREATE INDEX "dependencies_waits_for_task_id_idx" ON "dependencies" USING btree ("waits_for_task_id");--> statement-breakpoint
CREATE INDEX "events_space_id_idx" ON "events" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "events_agent_run_id_idx" ON "events" USING btree ("agent_run_id");--> statement-breakpoint
CREATE INDEX "events_occurred_at_idx" ON "events" USING btree ("occurred_at");--> statement-breakpoint
CREATE INDEX "goals_space_id_idx" ON "goals" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "knowledge_items_space_id_idx" ON "knowledge_items" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "knowledge_items_scope_idx" ON "knowledge_items" USING btree ("scope","scope_id");--> statement-breakpoint
CREATE INDEX "outputs_space_id_idx" ON "outputs" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "outputs_task_id_idx" ON "outputs" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "outputs_pay_approval_id_idx" ON "outputs" USING btree ("pay_approval_id");--> statement-breakpoint
CREATE INDEX "playbooks_space_id_idx" ON "playbooks" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "playbooks_goal_id_idx" ON "playbooks" USING btree ("goal_id");--> statement-breakpoint
CREATE INDEX "playbooks_template_id_idx" ON "playbooks" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "requests_space_id_idx" ON "requests" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "requests_task_id_idx" ON "requests" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "requests_agent_id_idx" ON "requests" USING btree ("agent_id");--> statement-breakpoint
CREATE INDEX "results_space_id_idx" ON "results" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "results_goal_id_idx" ON "results" USING btree ("goal_id");--> statement-breakpoint
CREATE INDEX "tasks_space_id_idx" ON "tasks" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "tasks_playbook_id_idx" ON "tasks" USING btree ("playbook_id");