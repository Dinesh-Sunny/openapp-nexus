ALTER TABLE "approvals" ADD COLUMN "match_id" text;--> statement-breakpoint
CREATE INDEX "providers_embedding_model_idx" ON "providers" USING btree ("embedding_model");--> statement-breakpoint
CREATE INDEX "approvals_match_id_idx" ON "approvals" USING btree ("match_id");