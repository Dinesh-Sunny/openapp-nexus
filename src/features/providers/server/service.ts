// Provider matching and job-offer logic: embed task text, pgvector top-K
// providers filtered on the served embedding model, the matcher Deep Agent
// ranks them, matches persist with an AgentRun and Event; offers, accepts
// (Approval kind `accept`, consumed once) and declines flow through the S3 rails.
import { randomUUID } from "node:crypto";
import {
  and,
  asc,
  cosineDistance,
  desc,
  eq,
  inArray,
  ne,
  sql,
} from "drizzle-orm";
import type { Db } from "../../../db/index.ts";
import {
  agentRuns,
  approvals,
  events,
  goals,
  idempotencyKeys,
  knowledgeItems,
  matches,
  playbooks,
  providers,
  spaces,
  tasks,
} from "../../../db/schema/index.ts";
import { type EmbeddingResult, embedTexts } from "../../../lib/ai/client.ts";
import { modelFor } from "../../../lib/ai/models.ts";
import type { Schema } from "../../../lib/api/index.ts";
import {
  ACCEPT_KIND,
  APPROVAL_TTL_MS,
  actionDigest,
  buildAcceptAction,
} from "../../../lib/goal-loop/index.ts";
import { toApproval, toTask } from "../../goal-plan/index.ts";
import {
  type MatcherCandidate,
  MatcherModelError,
  type MatcherRunResult,
  runMatcherAgent,
} from "../agent.ts";
import {
  MATCHER_AGENT_ID,
  MATCHER_PROMPT_VERSION,
  type MatchPick,
  TOP_K,
} from "../schema.ts";

export class MatchError extends Error {
  readonly status: number;
  readonly code: string;
  readonly title: string;

  constructor(status: number, code: string, title: string, detail: string) {
    super(detail);
    this.name = "MatchError";
    this.status = status;
    this.code = code;
    this.title = title;
  }
}

function newId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
}

type ProviderRow = typeof providers.$inferSelect;
type MatchRow = typeof matches.$inferSelect;
type TaskRow = typeof tasks.$inferSelect;
type ApprovalRow = typeof approvals.$inferSelect;
type AgentRunRow = typeof agentRuns.$inferSelect;

export function toProvider(row: ProviderRow): Schema<"Provider"> {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    niches: row.niches,
    platforms: row.platforms,
    rate: row.rate,
    verified: row.verified,
    bio: row.bio,
    isDemo: row.isDemo,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
    ...(row.rating !== null ? { rating: row.rating } : {}),
    ...(row.completedJobs !== null ? { completedJobs: row.completedJobs } : {}),
    ...(row.avatarUrl ? { avatarUrl: row.avatarUrl } : {}),
  };
}

export function toMatch(row: MatchRow): Schema<"TaskMatch"> {
  return {
    id: row.id,
    spaceId: row.spaceId,
    taskId: row.taskId,
    providerId: row.providerId,
    rank: row.rank,
    fitReasons: row.fitReasons,
    suggestedAngle: row.suggestedAngle,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
  };
}

function toAgentRun(row: AgentRunRow): Schema<"AgentRun"> {
  return {
    id: row.id,
    spaceId: row.spaceId,
    agentId: row.agentId,
    kind: row.kind,
    subject: row.subject,
    modelVersion: row.modelVersion,
    promptVersion: row.promptVersion,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
    ...(row.summary ? { summary: row.summary } : {}),
    ...(row.steps ? { steps: row.steps } : {}),
    ...(row.usedCredits !== null ? { usedCredits: row.usedCredits } : {}),
    ...(row.toolsUsed ? { toolsUsed: row.toolsUsed } : {}),
    ...(row.endedAt ? { endedAt: row.endedAt.toISOString() } : {}),
  };
}

export async function listProviders(db: Db): Promise<Schema<"Provider">[]> {
  const rows = await db.select().from(providers).orderBy(asc(providers.name));
  return rows.map(toProvider);
}

export async function listProviderJobs(
  db: Db,
  spaceId: string,
  providerId: string,
): Promise<Schema<"ProviderJob">[]> {
  const [provider] = await db
    .select({ id: providers.id })
    .from(providers)
    .where(eq(providers.id, providerId))
    .limit(1);
  if (!provider) {
    throw new MatchError(
      404,
      "not_found",
      "Provider not found",
      "No provider with that id.",
    );
  }
  const rows = await db
    .select({
      match: matches,
      task: tasks,
      space: spaces,
      playbookTitle: playbooks.title,
    })
    .from(matches)
    .innerJoin(tasks, eq(matches.taskId, tasks.id))
    .innerJoin(spaces, eq(matches.spaceId, spaces.id))
    .leftJoin(playbooks, eq(tasks.playbookId, playbooks.id))
    .where(
      and(
        eq(matches.spaceId, spaceId),
        eq(matches.providerId, providerId),
        ne(matches.status, "withdrawn"),
      ),
    )
    .orderBy(desc(matches.createdAt), asc(matches.rank));
  return rows.map((row) => ({
    id: row.match.id,
    spaceId: row.match.spaceId,
    spaceName: row.space.name,
    ...(row.space.location ? { spaceLocation: row.space.location } : {}),
    ...(row.playbookTitle ? { playbookTitle: row.playbookTitle } : {}),
    taskId: row.match.taskId,
    providerId: row.match.providerId,
    status: row.match.status,
    fitReasons: row.match.fitReasons,
    suggestedAngle: row.match.suggestedAngle,
    task: toTask(row.task),
    createdAt: row.match.createdAt.toISOString(),
    updatedAt: row.match.updatedAt.toISOString(),
    etag: row.match.etag,
  }));
}

async function loadTaskInSpace(
  db: Db,
  spaceId: string,
  taskId: string,
): Promise<TaskRow> {
  const [task] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.spaceId, spaceId)))
    .limit(1);
  if (!task) {
    throw new MatchError(
      404,
      "not_found",
      "Task not found",
      "No task with that id.",
    );
  }
  return task;
}

export async function listTaskMatches(
  db: Db,
  spaceId: string,
  taskId: string,
): Promise<Schema<"TaskMatch">[]> {
  await loadTaskInSpace(db, spaceId, taskId);
  const rows = await db
    .select()
    .from(matches)
    .where(and(eq(matches.taskId, taskId), eq(matches.spaceId, spaceId)))
    .orderBy(asc(matches.rank));
  return rows.map(toMatch);
}

function candidateFrom(row: ProviderRow): MatcherCandidate {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    niches: row.niches,
    platforms: row.platforms,
    rate: row.rate,
    verified: row.verified,
    bio: row.bio,
    rating: row.rating,
    completedJobs: row.completedJobs,
  };
}

export interface MatchTaskDeps {
  now?: Date;
  runMatcher?: (input: {
    task: {
      id: string;
      title: string;
      brief: string | null;
      channel: string | null;
      type: string;
    };
    goal: {
      title: string;
      targetUnit: string;
      targetValue: number;
      dueOn: string;
    };
    profile: readonly string[];
    candidates: readonly MatcherCandidate[];
  }) => Promise<MatcherRunResult>;
  embed?: (inputs: string[]) => Promise<EmbeddingResult>;
  idempotencyKey?: string;
}

export async function matchTask(
  db: Db,
  spaceId: string,
  taskId: string,
  deps: MatchTaskDeps = {},
): Promise<Schema<"MatchTaskResult">> {
  const now = deps.now ?? new Date();
  const runMatcher = deps.runMatcher ?? runMatcherAgent;
  const embed = deps.embed ?? embedTexts;
  const idempotencyKey = deps.idempotencyKey
    ? `match:${spaceId}:${taskId}:${deps.idempotencyKey}`
    : null;
  // Space check comes before any idempotency replay.
  const task = await loadTaskInSpace(db, spaceId, taskId);
  if (idempotencyKey) {
    const [stored] = await db
      .select({ response: idempotencyKeys.response })
      .from(idempotencyKeys)
      .where(eq(idempotencyKeys.key, idempotencyKey))
      .limit(1);
    if (stored) return stored.response as Schema<"MatchTaskResult">;
  }
  if (task.status === "booked" || task.assignee.type === "provider") {
    throw new MatchError(
      409,
      "task_taken",
      "Task already accepted",
      "A creator already accepted this task.",
    );
  }
  if (
    task.status === "planned" ||
    task.status === "waiting_for_you" ||
    task.status === "cancelled" ||
    task.status === "skipped" ||
    task.status === "done"
  ) {
    throw new MatchError(
      409,
      "task_not_ready",
      "Task is not ready for matching",
      "Approve the budget so tasks are queued before matching creators.",
    );
  }

  const [playbook] = await db
    .select({ id: playbooks.id, goalId: playbooks.goalId })
    .from(playbooks)
    .where(
      and(eq(playbooks.id, task.playbookId), eq(playbooks.spaceId, spaceId)),
    )
    .limit(1);
  if (!playbook) {
    throw new MatchError(
      404,
      "not_found",
      "Playbook not found",
      "The task's playbook is missing.",
    );
  }
  const [goal] = await db
    .select()
    .from(goals)
    .where(and(eq(goals.id, playbook.goalId), eq(goals.spaceId, spaceId)))
    .limit(1);
  if (!goal) {
    throw new MatchError(
      404,
      "not_found",
      "Goal not found",
      "The task's goal is missing.",
    );
  }

  const profileRows = await db
    .select({ text: knowledgeItems.text })
    .from(knowledgeItems)
    .where(
      and(
        eq(knowledgeItems.spaceId, spaceId),
        eq(knowledgeItems.scope, "space"),
      ),
    )
    .limit(12);
  const profile = profileRows.map((row) => row.text);

  const embedInput = [
    task.title,
    task.brief ?? "",
    task.channel ? `Channel: ${task.channel}` : "",
    goal.title,
    goal.targetUnit,
  ]
    .filter((part) => part.length > 0)
    .join(". ");
  const embedded = await embed([embedInput]);
  const vector = embedded.vectors[0];
  if (!vector) {
    throw new MatchError(
      500,
      "internal_error",
      "Something went wrong",
      "Could not embed the task text.",
    );
  }

  const candidateRows = await db
    .select()
    .from(providers)
    .where(eq(providers.embeddingModel, embedded.model))
    .orderBy(cosineDistance(providers.embedding, vector))
    .limit(TOP_K);
  if (candidateRows.length === 0) {
    throw new MatchError(
      422,
      "no_candidates",
      "No creators to match",
      `No creators are embedded with ${embedded.model} yet. Reseed the demo creators.`,
    );
  }
  const candidates = candidateRows.map(candidateFrom);

  const runId = newId("run_");
  const startedAt = new Date();
  let result: MatcherRunResult;
  try {
    result = await runMatcher({
      task: {
        id: task.id,
        title: task.title,
        brief: task.brief,
        channel: task.channel,
        type: task.type,
      },
      goal: {
        title: goal.title,
        targetUnit: goal.targetUnit,
        targetValue: goal.targetValue,
        dueOn: goal.dueOn,
      },
      profile,
      candidates,
    });
  } catch (error) {
    if (error instanceof MatcherModelError) {
      await db.insert(agentRuns).values({
        id: runId,
        spaceId,
        agentId: MATCHER_AGENT_ID,
        kind: "task",
        subject: { type: "task", id: taskId },
        modelVersion: modelFor("match"),
        promptVersion: MATCHER_PROMPT_VERSION,
        summary: `Matcher failed: ${error.reason}`.slice(0, 500),
        steps: [
          {
            action: "Matcher failed",
            because: error.reason,
            tool: "model",
            occurredAt: new Date().toISOString(),
          },
        ],
        usedCredits: 0,
        status: "failed",
        failureClass: "retryable",
        startedAt,
        endedAt: new Date(),
      });
      throw new MatchError(
        500,
        "match_failed",
        "Matching failed",
        `The matcher could not rank creators: ${error.reason}`,
      );
    }
    throw error;
  }

  const picks: MatchPick[] = result.picks;
  const steps: NonNullable<Schema<"AgentRun">["steps"]> = [
    {
      action: `Embedded task text with ${embedded.model}`,
      because: embedded.offline
        ? "Fireworks embeddings rejected; deterministic local fallback ranked candidates"
        : `Found ${candidates.length} closest creators by cosine distance`,
      tool: "embed",
      occurredAt: result.startedAt,
    },
    ...result.steps,
  ];

  return db.transaction(async (tx) => {
    const [locked] = await tx
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.spaceId, spaceId)))
      .for("update");
    if (!locked) {
      throw new MatchError(
        404,
        "not_found",
        "Task not found",
        "No task with that id.",
      );
    }
    if (locked.status === "booked" || locked.assignee.type === "provider") {
      throw new MatchError(
        409,
        "task_taken",
        "Task already accepted",
        "A creator already accepted this task.",
      );
    }
    if (idempotencyKey) {
      const [stored] = await tx
        .select({ response: idempotencyKeys.response })
        .from(idempotencyKeys)
        .where(eq(idempotencyKeys.key, idempotencyKey))
        .limit(1);
      if (stored) return stored.response as Schema<"MatchTaskResult">;
    }
    // A fresh match replaces every earlier non-accepted row for this task
    // (declined and withdrawn included) so the unique (task, provider) index
    // never collides on a re-match.
    await tx
      .delete(matches)
      .where(
        and(
          eq(matches.taskId, taskId),
          eq(matches.spaceId, spaceId),
          ne(matches.status, "accepted"),
        ),
      );
    const matchRows = await tx
      .insert(matches)
      .values(
        picks.map((pick, index) => ({
          id: newId("mat"),
          spaceId,
          taskId,
          providerId: pick.providerId,
          rank: index + 1,
          fitReasons: pick.fitReasons,
          suggestedAngle: pick.suggestedAngle,
          status: index === 0 ? ("offered" as const) : ("proposed" as const),
        })),
      )
      .returning();
    const [runRow] = await tx
      .insert(agentRuns)
      .values({
        id: runId,
        spaceId,
        agentId: MATCHER_AGENT_ID,
        kind: "task",
        subject: { type: "task", id: taskId },
        modelVersion: result.model,
        promptVersion: MATCHER_PROMPT_VERSION,
        summary: `Matched ${picks.length} creators for "${task.title}"`.slice(
          0,
          500,
        ),
        steps,
        usedCredits: result.usedCredits,
        status: "done",
        startedAt: new Date(result.startedAt),
        endedAt: new Date(result.endedAt),
      })
      .returning();
    if (!runRow) {
      throw new MatchError(
        500,
        "internal_error",
        "Something went wrong",
        "Could not save the run.",
      );
    }
    await tx.insert(events).values({
      id: newId("evt"),
      type: "task.matched",
      occurredAt: now,
      spaceId,
      subject: { type: "task", id: taskId },
      status: "done",
      agentRunId: runId,
    });
    const response: Schema<"MatchTaskResult"> = {
      run: toAgentRun(runRow),
      matches: matchRows
        .sort((left, right) => left.rank - right.rank)
        .map(toMatch),
    };
    if (idempotencyKey) {
      await tx.insert(idempotencyKeys).values({
        key: idempotencyKey,
        scopeId: taskId,
        response,
      });
    }
    return response;
  });
}

async function storedResponse(
  db: Db,
  key: string,
): Promise<unknown | undefined> {
  const [stored] = await db
    .select({ response: idempotencyKeys.response })
    .from(idempotencyKeys)
    .where(eq(idempotencyKeys.key, key))
    .limit(1);
  return stored?.response;
}

export interface OfferMatchDeps {
  now?: Date;
  idempotencyKey?: string;
}

export async function offerMatch(
  db: Db,
  spaceId: string,
  matchId: string,
  deps: OfferMatchDeps = {},
): Promise<Schema<"TaskMatch">> {
  const now = deps.now ?? new Date();
  const key = deps.idempotencyKey
    ? `match-offer:${spaceId}:${matchId}:${deps.idempotencyKey}`
    : null;
  // Space check before any idempotency replay.
  const [existingMatch] = await db
    .select()
    .from(matches)
    .where(and(eq(matches.id, matchId), eq(matches.spaceId, spaceId)))
    .limit(1);
  if (!existingMatch) {
    throw new MatchError(
      404,
      "not_found",
      "Match not found",
      "No match with that id.",
    );
  }
  if (key) {
    const stored = await storedResponse(db, key);
    if (stored) return stored as Schema<"TaskMatch">;
  }
  return db.transaction(async (tx) => {
    // Lock order everywhere: task -> match -> approval.
    const [task] = await tx
      .select()
      .from(tasks)
      .where(
        and(eq(tasks.id, existingMatch.taskId), eq(tasks.spaceId, spaceId)),
      )
      .for("update");
    if (!task) {
      throw new MatchError(
        404,
        "not_found",
        "Task not found",
        "The task for this match is missing.",
      );
    }
    const [match] = await tx
      .select()
      .from(matches)
      .where(and(eq(matches.id, matchId), eq(matches.spaceId, spaceId)))
      .for("update");
    if (!match) {
      throw new MatchError(
        404,
        "not_found",
        "Match not found",
        "No match with that id.",
      );
    }
    if (key) {
      const [stored] = await tx
        .select({ response: idempotencyKeys.response })
        .from(idempotencyKeys)
        .where(eq(idempotencyKeys.key, key))
        .limit(1);
      if (stored) return stored.response as Schema<"TaskMatch">;
    }
    if (task.status === "booked" || task.assignee.type === "provider") {
      throw new MatchError(
        409,
        "task_taken",
        "Task already accepted",
        "A creator already accepted this task.",
      );
    }
    if (match.status === "accepted" || match.status === "declined") {
      throw new MatchError(
        409,
        "match_closed",
        "Match closed",
        `This match is ${match.status}.`,
      );
    }
    if (match.status === "offered") return toMatch(match);
    const withdrawn = await tx
      .update(matches)
      .set({
        status: "withdrawn",
        updatedAt: now,
        etag: sql`${matches.etag}::int + 1`,
      })
      .where(
        and(
          eq(matches.taskId, match.taskId),
          eq(matches.spaceId, spaceId),
          eq(matches.status, "offered"),
        ),
      )
      .returning({ id: matches.id });
    if (withdrawn.length > 0) {
      // A withdrawn offer's waiting accept approval is voided so it can never be consumed.
      await tx
        .update(approvals)
        .set({
          status: "voided",
          updatedAt: now,
          etag: sql`${approvals.etag}::int + 1`,
        })
        .where(
          and(
            eq(approvals.spaceId, spaceId),
            eq(approvals.kind, ACCEPT_KIND),
            eq(approvals.status, "waiting_for_you"),
            inArray(
              approvals.matchId,
              withdrawn.map((row) => row.id),
            ),
          ),
        );
    }
    const [offered] = await tx
      .update(matches)
      .set({
        status: "offered",
        updatedAt: now,
        etag: sql`${matches.etag}::int + 1`,
      })
      .where(and(eq(matches.id, match.id), eq(matches.spaceId, spaceId)))
      .returning();
    if (!offered) {
      throw new MatchError(
        500,
        "internal_error",
        "Something went wrong",
        "Could not update the match.",
      );
    }
    await tx.insert(events).values({
      id: newId("evt"),
      type: "match.offered",
      occurredAt: now,
      spaceId,
      subject: { type: "task", id: match.taskId },
      status: "offered",
    });
    const response = toMatch(offered);
    if (key) {
      await tx.insert(idempotencyKeys).values({
        key,
        scopeId: matchId,
        response,
      });
    }
    return response;
  });
}

export interface AcceptJobDeps {
  now?: Date;
  idempotencyKey?: string;
}

export async function acceptJob(
  db: Db,
  spaceId: string,
  matchId: string,
  deps: AcceptJobDeps = {},
): Promise<Schema<"Approval">> {
  const now = deps.now ?? new Date();
  const key = deps.idempotencyKey
    ? `match-accept:${spaceId}:${matchId}:${deps.idempotencyKey}`
    : null;
  // Space check before any idempotency replay.
  const [existingMatch] = await db
    .select()
    .from(matches)
    .where(and(eq(matches.id, matchId), eq(matches.spaceId, spaceId)))
    .limit(1);
  if (!existingMatch) {
    throw new MatchError(
      404,
      "not_found",
      "Match not found",
      "No match with that id.",
    );
  }
  if (key) {
    const stored = await storedResponse(db, key);
    if (stored) return stored as Schema<"Approval">;
  }
  return db.transaction(async (tx) => {
    // Lock order everywhere: task -> match -> approval.
    const [task] = await tx
      .select()
      .from(tasks)
      .where(
        and(eq(tasks.id, existingMatch.taskId), eq(tasks.spaceId, spaceId)),
      )
      .for("update");
    if (!task) {
      throw new MatchError(
        404,
        "not_found",
        "Task not found",
        "The task for this match is missing.",
      );
    }
    const [match] = await tx
      .select()
      .from(matches)
      .where(and(eq(matches.id, matchId), eq(matches.spaceId, spaceId)))
      .for("update");
    if (!match) {
      throw new MatchError(
        404,
        "not_found",
        "Match not found",
        "No match with that id.",
      );
    }
    if (key) {
      const [stored] = await tx
        .select({ response: idempotencyKeys.response })
        .from(idempotencyKeys)
        .where(eq(idempotencyKeys.key, key))
        .limit(1);
      if (stored) return stored.response as Schema<"Approval">;
    }
    if (task.status === "booked" || task.assignee.type === "provider") {
      throw new MatchError(
        409,
        "approval_used",
        "Job already accepted",
        "This job was already accepted and cannot be accepted again.",
      );
    }
    if (match.status !== "offered") {
      throw new MatchError(
        409,
        "match_not_offered",
        "Job not offered",
        `This job is ${match.status}, not offered to you.`,
      );
    }
    const [provider] = await tx
      .select()
      .from(providers)
      .where(eq(providers.id, match.providerId))
      .limit(1);
    const [space] = await tx
      .select({ name: spaces.name })
      .from(spaces)
      .where(eq(spaces.id, spaceId))
      .limit(1);
    if (!provider || !space) {
      throw new MatchError(
        404,
        "not_found",
        "Not found",
        "The provider or Space for this job is missing.",
      );
    }
    // Creator sign-in lands in S7; until then only clearly marked demo
    // creators may accept or decline jobs.
    if (!provider.isDemo) {
      throw new MatchError(
        403,
        "forbidden",
        "Demo creators only",
        "Accepting and declining jobs is limited to demo creators until sign-in lands.",
      );
    }
    const action = buildAcceptAction({
      matchId: match.id,
      providerId: provider.id,
      taskId: task.id,
      taskTitle: task.title,
      providerName: provider.name,
      providerRate: provider.rate,
      costCredits: task.estimatedCredits ?? 0,
      spaceName: space.name,
    });
    const digest = actionDigest(spaceId, action);

    const existingRows = await tx
      .select()
      .from(approvals)
      .where(
        and(
          eq(approvals.spaceId, spaceId),
          eq(approvals.actionDigest, digest),
          ne(approvals.status, "voided"),
        ),
      );
    if (existingRows.some((row) => row.status === "consumed")) {
      throw new MatchError(
        409,
        "approval_used",
        "Job already accepted",
        "This accept was already used and cannot be used again.",
      );
    }
    const waiting = existingRows.find(
      (row) =>
        row.status === "waiting_for_you" &&
        row.expiresAt.getTime() > now.getTime(),
    );
    if (waiting) {
      const replay = toApproval(waiting);
      if (key) {
        await tx.insert(idempotencyKeys).values({
          key,
          scopeId: matchId,
          response: replay,
        });
      }
      return replay;
    }
    if (existingRows.some((row) => row.status === "waiting_for_you")) {
      await tx
        .update(approvals)
        .set({
          status: "expired",
          updatedAt: now,
          etag: sql`${approvals.etag}::int + 1`,
        })
        .where(
          and(
            eq(approvals.spaceId, spaceId),
            eq(approvals.actionDigest, digest),
            eq(approvals.status, "waiting_for_you"),
          ),
        );
    }

    const approvalId = newId("apv");
    const [inserted] = await tx
      .insert(approvals)
      .values({
        id: approvalId,
        spaceId,
        subject: { type: "task", id: task.id },
        kind: ACCEPT_KIND,
        matchId: match.id,
        what: action.what,
        why: action.because,
        ...(action.amount ? { amount: action.amount } : {}),
        costCredits: action.costCredits,
        actionDigest: digest,
        ifDeclined: "The job stays offered to other creators.",
        expiresAt: new Date(now.getTime() + APPROVAL_TTL_MS),
        status: "waiting_for_you",
      })
      .returning();
    if (!inserted) {
      throw new MatchError(
        500,
        "internal_error",
        "Something went wrong",
        "Could not create the accept approval.",
      );
    }
    await tx.insert(events).values({
      id: newId("evt"),
      type: "approval.requested",
      occurredAt: now,
      spaceId,
      subject: { type: "approval", id: approvalId },
      status: "waiting_for_you",
    });
    const response = toApproval(inserted);
    if (key) {
      await tx.insert(idempotencyKeys).values({
        key,
        scopeId: matchId,
        response,
      });
    }
    return response;
  });
}

export interface DeclineJobDeps {
  now?: Date;
  idempotencyKey?: string;
}

export async function declineJob(
  db: Db,
  spaceId: string,
  matchId: string,
  deps: DeclineJobDeps = {},
): Promise<Schema<"TaskMatch">> {
  const now = deps.now ?? new Date();
  const key = deps.idempotencyKey
    ? `match-decline:${spaceId}:${matchId}:${deps.idempotencyKey}`
    : null;
  // Space check before any idempotency replay.
  const [existingMatch] = await db
    .select()
    .from(matches)
    .where(and(eq(matches.id, matchId), eq(matches.spaceId, spaceId)))
    .limit(1);
  if (!existingMatch) {
    throw new MatchError(
      404,
      "not_found",
      "Match not found",
      "No match with that id.",
    );
  }
  if (key) {
    const stored = await storedResponse(db, key);
    if (stored) return stored as Schema<"TaskMatch">;
  }
  return db.transaction(async (tx) => {
    // Lock order everywhere: task -> match -> approval.
    const [task] = await tx
      .select()
      .from(tasks)
      .where(
        and(eq(tasks.id, existingMatch.taskId), eq(tasks.spaceId, spaceId)),
      )
      .for("update");
    if (!task) {
      throw new MatchError(
        404,
        "not_found",
        "Task not found",
        "The task for this match is missing.",
      );
    }
    const [match] = await tx
      .select()
      .from(matches)
      .where(and(eq(matches.id, matchId), eq(matches.spaceId, spaceId)))
      .for("update");
    if (!match) {
      throw new MatchError(
        404,
        "not_found",
        "Match not found",
        "No match with that id.",
      );
    }
    if (key) {
      const [stored] = await tx
        .select({ response: idempotencyKeys.response })
        .from(idempotencyKeys)
        .where(eq(idempotencyKeys.key, key))
        .limit(1);
      if (stored) return stored.response as Schema<"TaskMatch">;
    }
    const [provider] = await tx
      .select()
      .from(providers)
      .where(eq(providers.id, match.providerId))
      .limit(1);
    if (!provider) {
      throw new MatchError(
        404,
        "not_found",
        "Provider not found",
        "The creator for this job is missing.",
      );
    }
    // Creator sign-in lands in S7; until then only demo creators may decline.
    if (!provider.isDemo) {
      throw new MatchError(
        403,
        "forbidden",
        "Demo creators only",
        "Accepting and declining jobs is limited to demo creators until sign-in lands.",
      );
    }
    if (
      match.status === "accepted" ||
      task.status === "booked" ||
      task.assignee.type === "provider"
    ) {
      throw new MatchError(
        409,
        "already_accepted",
        "Job already accepted",
        "You can't release a job you already accepted here.",
      );
    }
    if (match.status === "declined") return toMatch(match);
    if (match.status !== "offered") {
      throw new MatchError(
        409,
        "match_not_offered",
        "Job not offered",
        `This job is ${match.status}, not offered to you.`,
      );
    }
    const [declined] = await tx
      .update(matches)
      .set({
        status: "declined",
        updatedAt: now,
        etag: sql`${matches.etag}::int + 1`,
      })
      .where(and(eq(matches.id, match.id), eq(matches.spaceId, spaceId)))
      .returning();
    if (!declined) {
      throw new MatchError(
        500,
        "internal_error",
        "Something went wrong",
        "Could not update the match.",
      );
    }
    // The declined offer's waiting accept approval can never be consumed.
    await tx
      .update(approvals)
      .set({
        status: "voided",
        updatedAt: now,
        etag: sql`${approvals.etag}::int + 1`,
      })
      .where(
        and(
          eq(approvals.spaceId, spaceId),
          eq(approvals.kind, ACCEPT_KIND),
          eq(approvals.status, "waiting_for_you"),
          eq(approvals.matchId, match.id),
        ),
      );
    // The task stays offered to others: offer the next proposed match, if any.
    const [next] = await tx
      .select()
      .from(matches)
      .where(
        and(
          eq(matches.taskId, match.taskId),
          eq(matches.spaceId, spaceId),
          eq(matches.status, "proposed"),
        ),
      )
      .orderBy(asc(matches.rank))
      .limit(1);
    if (next) {
      await tx
        .update(matches)
        .set({
          status: "offered",
          updatedAt: now,
          etag: sql`${matches.etag}::int + 1`,
        })
        .where(and(eq(matches.id, next.id), eq(matches.spaceId, spaceId)));
    }
    await tx.insert(events).values({
      id: newId("evt"),
      type: "match.declined",
      occurredAt: now,
      spaceId,
      subject: { type: "task", id: match.taskId },
      status: "declined",
    });
    const response = toMatch(declined);
    if (key) {
      await tx.insert(idempotencyKeys).values({
        key,
        scopeId: matchId,
        response,
      });
    }
    return response;
  });
}

export type { ApprovalRow };
