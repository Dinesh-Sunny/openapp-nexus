// Get hired marketplace: people's hire profiles, posted jobs, applications,
// conversations, messages and hire offers. Every row belongs to signed-in
// people (Better Auth user ids); nothing here is sample data.
import {
  boolean,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { Schema } from "../../lib/api/index.ts";
import { user } from "./auth.ts";
import { createdAt, updatedAt } from "./columns.ts";

type Money = Schema<"Money">;

export const talentProfiles = pgTable(
  "talent_profiles",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    headline: text("headline").notNull(),
    location: text("location"),
    bio: text("bio"),
    skills: jsonb("skills").$type<string[]>().notNull().default([]),
    rate: jsonb("rate").$type<Money>(),
    rateUnit: text("rate_unit").$type<"hour" | "day" | "project">(),
    available: boolean("available").notNull().default(true),
    format: text("format").$type<Schema<"WorkFormat">>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("talent_profiles_user_idx").on(t.userId)],
);

export const jobPosts = pgTable(
  "job_posts",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    brief: text("brief").notNull(),
    businessName: text("business_name").notNull(),
    location: text("location"),
    category: text("category"),
    skills: jsonb("skills").$type<string[]>().notNull().default([]),
    price: jsonb("price").$type<Money>().notNull(),
    format: text("format").$type<Schema<"WorkFormat">>(),
    dueAt: timestamp("due_at", { withTimezone: true }),
    status: text("status").$type<"open" | "closed">().notNull().default("open"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("job_posts_owner_idx").on(t.ownerId)],
);

export const jobApplications = pgTable(
  "job_applications",
  {
    id: text("id").primaryKey(),
    jobId: text("job_id")
      .notNull()
      .references(() => jobPosts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    note: text("note"),
    status: text("status")
      .$type<"applied" | "accepted" | "declined">()
      .notNull()
      .default("applied"),
    conversationId: text("conversation_id"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("job_applications_job_user_idx").on(t.jobId, t.userId),
    index("job_applications_user_idx").on(t.userId),
  ],
);

export const conversations = pgTable(
  "conversations",
  {
    id: text("id").primaryKey(),
    /** The person who started it. */
    aUserId: text("a_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bUserId: text("b_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    jobId: text("job_id"),
    talentId: text("talent_id"),
    aReadAt: timestamp("a_read_at", { withTimezone: true }),
    bReadAt: timestamp("b_read_at", { withTimezone: true }),
    lastMessage: text("last_message"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("conversations_a_idx").on(t.aUserId),
    index("conversations_b_idx").on(t.bUserId),
  ],
);

export const messages = pgTable(
  "messages",
  {
    id: text("id").primaryKey(),
    conversationId: text("conversation_id")
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    /** Null for system lines (offer accepted, hired). */
    senderId: text("sender_id"),
    text: text("text").notNull(),
    offerId: text("offer_id"),
    createdAt: createdAt(),
  },
  (t) => [index("messages_conversation_idx").on(t.conversationId)],
);

export const hireOffers = pgTable(
  "hire_offers",
  {
    id: text("id").primaryKey(),
    fromUserId: text("from_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    toUserId: text("to_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    talentId: text("talent_id"),
    conversationId: text("conversation_id"),
    title: text("title").notNull(),
    brief: text("brief"),
    price: jsonb("price").$type<Money>().notNull(),
    dueOn: text("due_on"),
    status: text("status")
      .$type<"sent" | "accepted" | "declined" | "withdrawn">()
      .notNull()
      .default("sent"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("hire_offers_from_idx").on(t.fromUserId),
    index("hire_offers_to_idx").on(t.toUserId),
  ],
);
