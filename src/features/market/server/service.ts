// Get hired marketplace on the database: hire profiles, posted jobs,
// applications, conversations, messages and hire offers between signed-in
// people. Every read and write is scoped to the person asking.
import { randomUUID } from "node:crypto";
import { and, desc, eq, gt, ilike, inArray, ne, or, sql } from "drizzle-orm";
import type { Db } from "../../../db/index.ts";
import { user } from "../../../db/schema/auth.ts";
import {
  conversations,
  hireOffers,
  jobApplications,
  jobPosts,
  messages,
  talentProfiles,
} from "../../../db/schema/market.ts";
import type { Schema } from "../../../lib/api/index.ts";

type Talent = Schema<"Talent">;
type Job = Schema<"Job">;
type Conversation = Schema<"Conversation">;
type ChatMessage = Schema<"ChatMessage">;
type HireOffer = Schema<"HireOffer">;
type JobApplication = Schema<"JobApplication">;

export class MarketError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const newId = (prefix: string) =>
  `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
const now = () => new Date();

// ---------- people ----------

type TalentRow = typeof talentProfiles.$inferSelect;

export function toTalent(r: TalentRow): Talent {
  return {
    id: r.id,
    name: r.name,
    headline: r.headline,
    ...(r.location ? { location: r.location } : {}),
    ...(r.bio ? { bio: r.bio } : {}),
    skills: r.skills ?? [],
    ...(r.rate ? { rate: r.rate } : {}),
    ...(r.rateUnit ? { rateUnit: r.rateUnit } : {}),
    available: r.available,
    ...(r.format ? { format: r.format } : {}),
  };
}

export async function listTalent(db: Db, q?: string): Promise<Talent[]> {
  const words = q?.trim();
  const rows = await db
    .select()
    .from(talentProfiles)
    .where(
      words
        ? or(
            ilike(talentProfiles.name, `%${words}%`),
            ilike(talentProfiles.headline, `%${words}%`),
            ilike(talentProfiles.location, `%${words}%`),
            sql`${talentProfiles.skills}::text ilike ${`%${words}%`}`,
          )
        : undefined,
    )
    .orderBy(desc(talentProfiles.available), desc(talentProfiles.updatedAt))
    .limit(100);
  return rows.map(toTalent);
}

export async function getTalent(db: Db, id: string): Promise<Talent> {
  const [row] = await db
    .select()
    .from(talentProfiles)
    .where(eq(talentProfiles.id, id))
    .limit(1);
  if (!row) throw new MarketError(404, "No profile with that id.");
  return toTalent(row);
}

export async function myTalent(db: Db, me: string): Promise<Talent> {
  const [row] = await db
    .select()
    .from(talentProfiles)
    .where(eq(talentProfiles.userId, me))
    .limit(1);
  if (!row) throw new MarketError(404, "You have no hire profile yet.");
  return toTalent(row);
}

export async function saveMyTalent(
  db: Db,
  me: string,
  input: Schema<"TalentInput">,
): Promise<Talent> {
  const values = {
    name: input.name,
    headline: input.headline,
    location: input.location ?? null,
    bio: input.bio ?? null,
    skills: input.skills,
    rate: input.rate ?? null,
    rateUnit: input.rateUnit ?? null,
    available: input.available,
    format: input.format ?? null,
    updatedAt: now(),
  };
  const [row] = await db
    .insert(talentProfiles)
    .values({ id: newId("tal"), userId: me, ...values })
    .onConflictDoUpdate({ target: talentProfiles.userId, set: values })
    .returning();
  if (!row) throw new MarketError(500, "Could not save your profile.");
  return toTalent(row);
}

// ---------- jobs ----------

type JobRow = typeof jobPosts.$inferSelect;

function toJob(
  r: JobRow,
  me: string,
  app?: { status: string; note: string | null },
  applicants?: number,
): Job {
  const mine = r.ownerId === me;
  const status: Job["status"] = app
    ? app.status === "accepted"
      ? "accepted"
      : app.status === "declined"
        ? "declined"
        : "applied"
    : "open";
  return {
    id: r.id,
    providerId: r.ownerId,
    title: r.title,
    brief: r.brief,
    business: {
      name: r.businessName,
      ...(r.location ? { location: r.location } : {}),
    },
    ...(r.category ? { category: r.category } : {}),
    skills: r.skills ?? [],
    price: r.price,
    fee: {
      amount: Math.round(r.price.amount * 0.1),
      currency: r.price.currency,
    },
    ...(r.format ? { format: r.format } : {}),
    ...(r.dueAt ? { timeSlotAt: r.dueAt.toISOString() } : {}),
    ...(app?.note ? { applicationNote: app.note } : {}),
    status,
    mine,
    ...(mine && applicants !== undefined ? { applicants } : {}),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    etag: String(r.updatedAt.getTime()),
  };
}

async function applicationsByJob(db: Db, me: string, jobIds: string[]) {
  if (!jobIds.length)
    return new Map<string, { status: string; note: string | null }>();
  const rows = await db
    .select({
      jobId: jobApplications.jobId,
      status: jobApplications.status,
      note: jobApplications.note,
    })
    .from(jobApplications)
    .where(
      and(
        eq(jobApplications.userId, me),
        inArray(jobApplications.jobId, jobIds),
      ),
    );
  return new Map(
    rows.map((r) => [r.jobId, { status: r.status, note: r.note }]),
  );
}

async function applicantCounts(db: Db, jobIds: string[]) {
  if (!jobIds.length) return new Map<string, number>();
  const rows = await db
    .select({
      jobId: jobApplications.jobId,
      n: sql<number>`count(*)::int`,
    })
    .from(jobApplications)
    .where(inArray(jobApplications.jobId, jobIds))
    .groupBy(jobApplications.jobId);
  return new Map(rows.map((r) => [r.jobId, r.n]));
}

/** Open jobs from others, jobs you applied to, and jobs you posted. */
export async function listJobs(db: Db, me: string, status?: string) {
  const mineApplied = db
    .select({ id: jobApplications.jobId })
    .from(jobApplications)
    .where(eq(jobApplications.userId, me));
  const rows = await db
    .select()
    .from(jobPosts)
    .where(
      or(
        eq(jobPosts.status, "open"),
        eq(jobPosts.ownerId, me),
        inArray(jobPosts.id, mineApplied),
      ),
    )
    .orderBy(desc(jobPosts.createdAt))
    .limit(200);
  const ids = rows.map((r) => r.id);
  const [apps, counts] = await Promise.all([
    applicationsByJob(db, me, ids),
    applicantCounts(db, ids),
  ]);
  const jobs = rows.map((r) =>
    toJob(r, me, apps.get(r.id), counts.get(r.id) ?? 0),
  );
  const wanted = status?.split(",").filter(Boolean);
  return wanted?.length
    ? jobs.filter(
        (j) =>
          wanted.includes(j.status) && !(j.mine && wanted.includes("open")),
      )
    : jobs;
}

export async function getJob(db: Db, me: string, jobId: string): Promise<Job> {
  const [row] = await db
    .select()
    .from(jobPosts)
    .where(eq(jobPosts.id, jobId))
    .limit(1);
  if (!row) throw new MarketError(404, "No job with that id.");
  const [apps, counts] = await Promise.all([
    applicationsByJob(db, me, [jobId]),
    applicantCounts(db, [jobId]),
  ]);
  return toJob(row, me, apps.get(jobId), counts.get(jobId) ?? 0);
}

export async function postJob(
  db: Db,
  me: string,
  input: Schema<"JobPostInput">,
): Promise<Job> {
  const [row] = await db
    .insert(jobPosts)
    .values({
      id: newId("job"),
      ownerId: me,
      title: input.title,
      brief: input.brief,
      businessName: input.businessName,
      location: input.location ?? null,
      category: input.category ?? null,
      skills: input.skills ?? [],
      price: input.price,
      format: input.format ?? null,
      dueAt: input.dueAt ? new Date(input.dueAt) : null,
    })
    .returning();
  if (!row) throw new MarketError(500, "Could not post the job.");
  return toJob(row, me, undefined, 0);
}

// ---------- conversations ----------

type ConvRow = typeof conversations.$inferSelect;

async function nameOf(
  db: Db,
  userId: string,
): Promise<{ name: string; headline?: string; talentId?: string }> {
  const [profile] = await db
    .select({
      id: talentProfiles.id,
      name: talentProfiles.name,
      headline: talentProfiles.headline,
    })
    .from(talentProfiles)
    .where(eq(talentProfiles.userId, userId))
    .limit(1);
  if (profile)
    return {
      name: profile.name,
      headline: profile.headline,
      talentId: profile.id,
    };
  const [u] = await db
    .select({ name: user.name, email: user.email })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);
  return { name: u?.name || u?.email.split("@")[0] || "Someone" };
}

async function toConversation(
  db: Db,
  c: ConvRow,
  me: string,
): Promise<Conversation> {
  const other = c.aUserId === me ? c.bUserId : c.aUserId;
  const readAt = c.aUserId === me ? c.aReadAt : c.bReadAt;
  const who = await nameOf(db, other);
  let headline = who.headline;
  if (c.jobId) {
    const [job] = await db
      .select({
        title: jobPosts.title,
        business: jobPosts.businessName,
        owner: jobPosts.ownerId,
      })
      .from(jobPosts)
      .where(eq(jobPosts.id, c.jobId))
      .limit(1);
    if (job) {
      headline = job.title;
      if (job.owner === other) who.name = job.business;
    }
  }
  const [unread] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(messages)
    .where(
      and(
        eq(messages.conversationId, c.id),
        ne(messages.senderId, me),
        readAt ? gt(messages.createdAt, readAt) : undefined,
      ),
    );
  return {
    id: c.id,
    ...(c.jobId ? { jobId: c.jobId } : {}),
    ...(who.talentId
      ? { talentId: who.talentId }
      : c.talentId
        ? { talentId: c.talentId }
        : {}),
    withName: who.name,
    ...(headline ? { withHeadline: headline } : {}),
    ...(c.lastMessage ? { lastMessage: c.lastMessage } : {}),
    unread: unread?.n ?? 0,
    updatedAt: c.updatedAt.toISOString(),
  };
}

async function ownConversation(
  db: Db,
  me: string,
  id: string,
): Promise<ConvRow> {
  const [c] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, id))
    .limit(1);
  if (!c || (c.aUserId !== me && c.bUserId !== me))
    throw new MarketError(404, "No conversation with that id.");
  return c;
}

export async function listConversations(db: Db, me: string) {
  const rows = await db
    .select()
    .from(conversations)
    .where(or(eq(conversations.aUserId, me), eq(conversations.bUserId, me)))
    .orderBy(desc(conversations.updatedAt))
    .limit(100);
  return Promise.all(rows.map((c) => toConversation(db, c, me)));
}

async function addMessage(
  db: Db,
  conversationId: string,
  senderId: string | null,
  text: string,
  offerId?: string,
): Promise<ChatMessage> {
  const [m] = await db
    .insert(messages)
    .values({
      id: newId("msg"),
      conversationId,
      senderId,
      text: text.slice(0, 2000),
      offerId: offerId ?? null,
    })
    .returning();
  await db
    .update(conversations)
    .set({ lastMessage: text.slice(0, 200), updatedAt: now() })
    .where(eq(conversations.id, conversationId));
  if (!m) throw new MarketError(500, "Could not send.");
  return {
    id: m.id,
    conversationId,
    from: senderId ? "you" : "system",
    text: m.text,
    ...(m.offerId ? { offerId: m.offerId } : {}),
    createdAt: m.createdAt.toISOString(),
  };
}

/** Finds or opens the conversation between you and someone else. */
async function openWith(
  db: Db,
  me: string,
  other: string,
  ref: { jobId?: string; talentId?: string },
): Promise<ConvRow> {
  if (other === me) throw new MarketError(400, "That's you.");
  const pair = or(
    and(eq(conversations.aUserId, me), eq(conversations.bUserId, other)),
    and(eq(conversations.aUserId, other), eq(conversations.bUserId, me)),
  );
  const [existing] = await db
    .select()
    .from(conversations)
    .where(
      and(pair, ref.jobId ? eq(conversations.jobId, ref.jobId) : undefined),
    )
    .orderBy(desc(conversations.updatedAt))
    .limit(1);
  if (existing) return existing;
  const [created] = await db
    .insert(conversations)
    .values({
      id: newId("cnv"),
      aUserId: me,
      bUserId: other,
      jobId: ref.jobId ?? null,
      talentId: ref.talentId ?? null,
      aReadAt: now(),
    })
    .returning();
  if (!created) throw new MarketError(500, "Could not open the conversation.");
  return created;
}

export async function startConversation(
  db: Db,
  me: string,
  input: Schema<"ConversationStart">,
): Promise<Conversation> {
  let other: string | undefined;
  if (input.talentId) {
    const [p] = await db
      .select({ userId: talentProfiles.userId })
      .from(talentProfiles)
      .where(eq(talentProfiles.id, input.talentId))
      .limit(1);
    other = p?.userId;
  } else if (input.jobId) {
    const [j] = await db
      .select({ owner: jobPosts.ownerId })
      .from(jobPosts)
      .where(eq(jobPosts.id, input.jobId))
      .limit(1);
    other = j?.owner;
  }
  if (!other) throw new MarketError(404, "No person or job with that id.");
  const conv = await openWith(db, me, other, {
    ...(input.jobId ? { jobId: input.jobId } : {}),
    ...(input.talentId ? { talentId: input.talentId } : {}),
  });
  if (input.text?.trim()) await addMessage(db, conv.id, me, input.text.trim());
  const [fresh] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, conv.id));
  return toConversation(db, fresh ?? conv, me);
}

function toOffer(
  o: typeof hireOffers.$inferSelect,
  me: string,
  counterpart: string,
): HireOffer {
  return {
    id: o.id,
    direction: o.fromUserId === me ? "sent" : "received",
    ...(o.talentId ? { talentId: o.talentId } : {}),
    ...(o.conversationId ? { conversationId: o.conversationId } : {}),
    counterpartName: counterpart,
    title: o.title,
    ...(o.brief ? { brief: o.brief } : {}),
    price: o.price,
    ...(o.dueOn ? { dueOn: o.dueOn } : {}),
    status: o.status,
    createdAt: o.createdAt.toISOString(),
  };
}

export async function getConversation(db: Db, me: string, id: string) {
  const c = await ownConversation(db, me, id);
  const conv = await toConversation(db, c, me);
  const rows = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(messages.createdAt);
  const offers = await db
    .select()
    .from(hireOffers)
    .where(eq(hireOffers.conversationId, id));
  // Opening the thread marks it read for you.
  await db
    .update(conversations)
    .set(c.aUserId === me ? { aReadAt: now() } : { bReadAt: now() })
    .where(eq(conversations.id, id));
  return {
    ...conv,
    unread: 0,
    messages: rows.map(
      (m): ChatMessage => ({
        id: m.id,
        conversationId: id,
        from:
          m.senderId === null ? "system" : m.senderId === me ? "you" : "them",
        text: m.text,
        ...(m.offerId ? { offerId: m.offerId } : {}),
        createdAt: m.createdAt.toISOString(),
      }),
    ),
    offers: offers.map((o) => toOffer(o, me, conv.withName)),
  };
}

export async function sendMessage(
  db: Db,
  me: string,
  id: string,
  text: string,
) {
  await ownConversation(db, me, id);
  const m = await addMessage(db, id, me, text);
  await db
    .update(conversations)
    .set(
      (await ownConversation(db, me, id)).aUserId === me
        ? { aReadAt: now() }
        : { bReadAt: now() },
    )
    .where(eq(conversations.id, id));
  return m;
}

// ---------- offers ----------

export async function listOffers(db: Db, me: string): Promise<HireOffer[]> {
  const rows = await db
    .select()
    .from(hireOffers)
    .where(or(eq(hireOffers.fromUserId, me), eq(hireOffers.toUserId, me)))
    .orderBy(desc(hireOffers.createdAt))
    .limit(100);
  return Promise.all(
    rows.map(async (o) => {
      const other = o.fromUserId === me ? o.toUserId : o.fromUserId;
      return toOffer(o, me, (await nameOf(db, other)).name);
    }),
  );
}

export async function createOffer(
  db: Db,
  me: string,
  input: Schema<"HireOfferInput">,
): Promise<HireOffer> {
  const [p] = await db
    .select()
    .from(talentProfiles)
    .where(eq(talentProfiles.id, input.talentId))
    .limit(1);
  if (!p) throw new MarketError(404, "No person with that id.");
  const conv = await openWith(db, me, p.userId, { talentId: p.id });
  const [o] = await db
    .insert(hireOffers)
    .values({
      id: newId("hof"),
      fromUserId: me,
      toUserId: p.userId,
      talentId: p.id,
      conversationId: conv.id,
      title: input.title,
      brief: input.brief ?? null,
      price: input.price,
      dueOn: input.dueOn ?? null,
    })
    .returning();
  if (!o) throw new MarketError(500, "Could not send the offer.");
  await addMessage(db, conv.id, me, `Offer: ${o.title}`, o.id);
  return toOffer(o, me, p.name);
}

export async function respondToOffer(
  db: Db,
  me: string,
  offerId: string,
  decision: "accept" | "decline",
): Promise<HireOffer> {
  const [o] = await db
    .select()
    .from(hireOffers)
    .where(eq(hireOffers.id, offerId))
    .limit(1);
  if (!o || (o.toUserId !== me && o.fromUserId !== me))
    throw new MarketError(404, "No offer with that id.");
  if (o.toUserId !== me || o.status !== "sent")
    throw new MarketError(409, "This offer can't be answered.");
  const status = decision === "accept" ? "accepted" : "declined";
  const [u] = await db
    .update(hireOffers)
    .set({ status, updatedAt: now() })
    .where(eq(hireOffers.id, offerId))
    .returning();
  if (o.conversationId)
    await addMessage(
      db,
      o.conversationId,
      null,
      `${decision === "accept" ? "Offer accepted" : "Offer declined"}: ${o.title}`,
    );
  return toOffer(u ?? o, me, (await nameOf(db, o.fromUserId)).name);
}

// ---------- applications ----------

export async function applyToJob(
  db: Db,
  me: string,
  jobId: string,
  note?: string,
): Promise<Job> {
  const [job] = await db
    .select()
    .from(jobPosts)
    .where(eq(jobPosts.id, jobId))
    .limit(1);
  if (!job || job.status !== "open")
    throw new MarketError(404, "This job is not open.");
  if (job.ownerId === me) throw new MarketError(400, "You posted this job.");
  const conv = await openWith(db, me, job.ownerId, { jobId });
  await db
    .insert(jobApplications)
    .values({
      id: newId("app"),
      jobId,
      userId: me,
      note: note?.slice(0, 1000) ?? null,
      conversationId: conv.id,
    })
    .onConflictDoNothing();
  await addMessage(
    db,
    conv.id,
    me,
    note?.trim() || `I'd like to do "${job.title}".`,
  );
  return getJob(db, me, jobId);
}

export async function listApplications(
  db: Db,
  me: string,
  jobId: string,
): Promise<JobApplication[]> {
  const [job] = await db
    .select()
    .from(jobPosts)
    .where(eq(jobPosts.id, jobId))
    .limit(1);
  if (!job || job.ownerId !== me)
    throw new MarketError(404, "No job of yours with that id.");
  const rows = await db
    .select()
    .from(jobApplications)
    .where(eq(jobApplications.jobId, jobId))
    .orderBy(desc(jobApplications.createdAt));
  return Promise.all(
    rows.map(async (a) => {
      const who = await nameOf(db, a.userId);
      return {
        id: a.id,
        jobId,
        applicantName: who.name,
        ...(who.headline ? { applicantHeadline: who.headline } : {}),
        ...(who.talentId ? { talentId: who.talentId } : {}),
        ...(a.note ? { note: a.note } : {}),
        ...(a.conversationId ? { conversationId: a.conversationId } : {}),
        status: a.status,
        createdAt: a.createdAt.toISOString(),
      };
    }),
  );
}

export async function respondToApplication(
  db: Db,
  me: string,
  jobId: string,
  applicationId: string,
  decision: "accept" | "decline",
): Promise<JobApplication> {
  const [job] = await db
    .select()
    .from(jobPosts)
    .where(eq(jobPosts.id, jobId))
    .limit(1);
  if (!job || job.ownerId !== me)
    throw new MarketError(404, "No job of yours with that id.");
  const [a] = await db
    .update(jobApplications)
    .set({
      status: decision === "accept" ? "accepted" : "declined",
      updatedAt: now(),
    })
    .where(
      and(
        eq(jobApplications.id, applicationId),
        eq(jobApplications.jobId, jobId),
      ),
    )
    .returning();
  if (!a) throw new MarketError(404, "No application with that id.");
  if (a.conversationId)
    await addMessage(
      db,
      a.conversationId,
      null,
      decision === "accept"
        ? `Hired for "${job.title}"`
        : `Not picked for "${job.title}"`,
    );
  const all = await listApplications(db, me, jobId);
  const out = all.find((x) => x.id === a.id);
  if (!out) throw new MarketError(500, "Could not update.");
  return out;
}
