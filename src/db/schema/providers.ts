// Postgres schema mapped from docs/api/openapi.yaml (components.schemas).
// Contract enums are stored as snake_case text; ids are the contract's prefixed text ids.
import { pgTable, text, vector } from "drizzle-orm/pg-core";
import { EMBEDDING_DIMENSIONS } from "../../lib/ai/models.ts";
import { createdAt, etag, updatedAt } from "./columns.ts";

// The contract has no Provider schema yet (only ProviderAssignee and provider_note references).
export const providers = pgTable("providers", {
  id: text("id").primaryKey(),
  embedding: vector("embedding", { dimensions: EMBEDDING_DIMENSIONS }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  etag: etag(),
});
