CREATE TABLE "criteria" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"goal_id" text NOT NULL,
	"text" text NOT NULL,
	"source" text NOT NULL,
	"evidence" text,
	"source_url" text,
	"status" text DEFAULT 'open' NOT NULL,
	"met_by" text,
	"met_note" text,
	"met_output_id" text,
	"position" integer DEFAULT 0 NOT NULL,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "criterion_id" text;--> statement-breakpoint
ALTER TABLE "criteria" ADD CONSTRAINT "criteria_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "criteria" ADD CONSTRAINT "criteria_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "criteria_space_id_idx" ON "criteria" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "criteria_goal_id_idx" ON "criteria" USING btree ("goal_id");--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_criterion_id_criteria_id_fk" FOREIGN KEY ("criterion_id") REFERENCES "public"."criteria"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tasks_criterion_id_idx" ON "tasks" USING btree ("criterion_id");