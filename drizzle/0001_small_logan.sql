ALTER TABLE "playbook_templates" ADD COLUMN "business_name" text;--> statement-breakpoint
ALTER TABLE "playbook_templates" ADD COLUMN "owner" text;--> statement-breakpoint
ALTER TABLE "playbook_templates" ADD COLUMN "result" text;--> statement-breakpoint
ALTER TABLE "playbook_templates" ADD COLUMN "source_url" text;--> statement-breakpoint
ALTER TABLE "playbook_templates" ADD COLUMN "source_quote" text;--> statement-breakpoint
ALTER TABLE "playbook_templates" ADD COLUMN "tags" jsonb;--> statement-breakpoint
CREATE INDEX "playbook_templates_embedding_idx" ON "playbook_templates" USING hnsw ("embedding" vector_cosine_ops);