// Credits ledger: every change to a person's credits is one row (signup
// bonus, plan refill, top-up, an agent run, an adjustment). The balance is
// the sum, so it can always be explained line by line.
import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth.ts";

export type CreditKind = "signup_bonus" | "plan" | "top_up" | "run" | "adjust";

export const creditEntries = pgTable(
  "credit_entries",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** Positive adds credits, negative uses them. */
    delta: integer("delta").notNull(),
    kind: text("kind").$type<CreditKind>().notNull(),
    note: text("note").notNull(),
    /** The run, Stripe session or plan period this row belongs to; unique per kind. */
    refId: text("ref_id"),
    /** Plan credits reset monthly; top-ups and the signup bonus never expire. */
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    /** Internal: what the AI work cost us at Fireworks, in USD millionths. */
    costMicros: integer("cost_micros"),
    /** Internal: tokens the AI work used. */
    tokens: integer("tokens"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("credit_entries_user_id_idx").on(table.userId),
    index("credit_entries_ref_idx").on(table.kind, table.refId),
  ],
);
