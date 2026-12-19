CREATE TABLE "matches" (
	"id" text PRIMARY KEY NOT NULL,
	"space_id" text NOT NULL,
	"task_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"rank" integer NOT NULL,
	"fit_reasons" jsonb NOT NULL,
	"suggested_angle" text NOT NULL,
	"status" text DEFAULT 'proposed' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"etag" text DEFAULT '1' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "name" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "location" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "niches" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "platforms" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "rate" jsonb DEFAULT '{"amount":0,"currency":"GBP"}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "rating" numeric(3, 2);--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "completed_jobs" integer;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "avatar_url" text;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "bio" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "is_demo" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "providers" ADD COLUMN "embedding_model" text;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_space_id_spaces_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."spaces"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_provider_id_providers_id_fk" FOREIGN KEY ("provider_id") REFERENCES "public"."providers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "matches_space_id_idx" ON "matches" USING btree ("space_id");--> statement-breakpoint
CREATE INDEX "matches_task_id_idx" ON "matches" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "matches_provider_id_idx" ON "matches" USING btree ("provider_id");--> statement-breakpoint
CREATE UNIQUE INDEX "matches_task_provider_idx" ON "matches" USING btree ("task_id","provider_id");--> statement-breakpoint
CREATE INDEX "providers_embedding_idx" ON "providers" USING hnsw ("embedding" vector_cosine_ops);