// Shared column builders for every schema domain.
import { numeric, text, timestamp } from "drizzle-orm/pg-core";

export const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
export const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true }).notNull().defaultNow();
export const etag = () => text("etag").notNull().default("1");
export const measureValue = (name: string) =>
  numeric(name, { precision: 14, scale: 4, mode: "number" });
