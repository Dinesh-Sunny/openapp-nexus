// Openapp's MCP tools: a few jobs, not one tool per endpoint. Identity and
// Space come from the API key; spending credits or reaching other people needs
// `confirm: true`, and approving money, rights or posting stays in the app.
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "../../../db/index.ts";
import { user } from "../../../db/schema/auth.ts";
import type { Schema } from "../../../lib/api/index.ts";
import {
  creditBalance,
  nearLimit,
  PLANS,
  type PlanId,
  usedThisMonth,
} from "../../../lib/credits.ts";
import {
  EMPTY_PROFILE,
  readFitProfile,
  writeFitProfile,
} from "../../../lib/fit-profile-store.ts";
import {
  handleGetOpportunity,
  handleListOpportunities,
} from "../../explore/index.ts";
import {
  evaluate,
  FIT_STATUS,
  fromOpportunity,
  headline,
} from "../../fit/index.ts";
import {
  handleCreateCriterion,
  handleCreateGoal,
  handleGetGoal,
  handleListApprovals,
  handleListCriteria,
  handleListGoals,
  handleListOutputs,
  handleListTasks,
  handlePlanGoal,
  handleRunTask,
} from "../../goal-plan/index.ts";
import { market } from "../../market/index.ts";
import { type ApiResult, callApi, type McpContext } from "./call.ts";

type Opportunity = Schema<"Opportunity">;
type Text = { type: "text"; text: string };
type ToolResult = { content: Text[]; isError?: boolean };

const READ = { readOnlyHint: true, openWorldHint: false } as const;

/** Compact JSON: tool results go into the model's context, so keep them small. */
function ok(data: unknown, next?: string): ToolResult {
  const content: Text[] = [{ type: "text", text: JSON.stringify(data) }];
  if (next) content.push({ type: "text", text: `Next: ${next}` });
  return { content };
}

function fail(message: string): ToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

function failFrom(
  result: Extract<ApiResult, { ok: false }>,
  what: string,
): ToolResult {
  const hint: Record<number, string> = {
    401: "The API key is no longer valid. Create a new one in Openapp > Use in AI tools.",
    402: "Out of credits. Ask the person to top up at /pricing, then try again.",
    404: `List them first to get a valid ${what} id.`,
    409: "This needs the person in Openapp first (an approval or setup step). Give them the Goal link to approve, then try again.",
    429: "Too many calls. Wait a minute, then try again.",
  };
  return fail(
    `${result.message}${hint[result.status] ? ` ${hint[result.status]}` : ""}`,
  );
}

const needConfirm = (what: string) =>
  fail(
    `${what} Show the person what will happen, get their yes, then call again with confirm: true.`,
  );

const money = (m?: { amount: number; currency: string }) =>
  m ? `${(m.amount / 100).toLocaleString("en-GB")} ${m.currency}` : undefined;

const today = () => new Date().toISOString().slice(0, 10);

function brief(o: Opportunity, profile: Schema<"FitProfile">, origin: string) {
  const fit = evaluate(fromOpportunity(o), profile);
  const reason = headline(fit);
  return {
    id: o.id,
    title: o.title,
    host: o.host?.split("\n")[0],
    kind: o.stream ? "earning_stream" : o.kind,
    value: money(o.value),
    deadline: o.deadline ?? "always open",
    category: o.category,
    fit: FIT_STATUS[fit.status].label,
    ...(reason && fit.status !== "qualify"
      ? { fitNote: reason.fix ?? reason.label }
      : {}),
    url: `${origin}/opportunities/${o.id}`,
  };
}

async function profileFor(ctx: McpContext) {
  return (await readFitProfile(createDb(), ctx.userId)) ?? EMPTY_PROFILE;
}

async function allOpportunities(
  ctx: McpContext,
): Promise<Opportunity[] | ToolResult> {
  const res = await callApi<{ items: Opportunity[] }>(
    ctx,
    "/opportunities",
    handleListOpportunities,
  );
  return res.ok ? res.data.items : failFrom(res, "opportunity");
}

export function registerTools(server: McpServer, ctx: McpContext) {
  server.registerTool(
    "openapp_whoami",
    {
      title: "Who am I in Openapp",
      description:
        "The Openapp account and Space this key acts for, plan, credits left and used this month. Call first to check the connection.",
      annotations: READ,
    },
    async () => {
      const db = createDb();
      const [row] = await db
        .select()
        .from(user)
        .where(eq(user.id, ctx.userId))
        .limit(1);
      if (!row) return fail("This key's account no longer exists.");
      const [balance, used] = await Promise.all([
        creditBalance(db, ctx.userId),
        usedThisMonth(db, ctx.userId),
      ]);
      const plan = (row.plan ?? "free") as PlanId;
      return ok({
        email: row.email,
        name: row.name,
        spaceId: ctx.spaceId,
        plan: PLANS[plan]?.name ?? "Free",
        credits: balance,
        usedThisMonth: used,
        monthlyCap: row.monthlyCap ?? null,
        nearLimit: nearLimit(used, balance, row.monthlyCap ?? null),
        app: ctx.origin,
      });
    },
  );

  server.registerTool(
    "openapp_search_opportunities",
    {
      title: "Find opportunities",
      description:
        "Search open competitions, hackathons, grants and ongoing earning streams, checked against the person's Profile. Returns a short list, best fit first.",
      inputSchema: {
        query: z
          .string()
          .max(120)
          .optional()
          .describe("Words to match in title, host, category or tags"),
        shelf: z
          .enum(["competitions", "earning_streams", "all"])
          .default("all")
          .describe(
            "competitions = one-off with a deadline; earning_streams = ongoing payouts",
          ),
        fit: z
          .enum(["qualify", "qualify_or_almost", "any"])
          .default("qualify_or_almost")
          .describe("Filter by eligibility against the person's Profile"),
        closingWithinDays: z.number().int().min(1).max(365).optional(),
        limit: z.number().int().min(1).max(25).default(10),
      },
      annotations: READ,
    },
    async ({ query, shelf, fit, closingWithinDays, limit }) => {
      const all = await allOpportunities(ctx);
      if (!Array.isArray(all)) return all;
      const profile = await profileFor(ctx);
      const now = today();
      const until = closingWithinDays
        ? new Date(Date.now() + closingWithinDays * 86_400_000)
            .toISOString()
            .slice(0, 10)
        : undefined;
      const words = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
      const rows = all
        .filter((o) =>
          shelf === "all"
            ? true
            : shelf === "earning_streams"
              ? !!o.stream
              : !o.stream,
        )
        .filter((o) => !o.deadline || o.deadline >= now)
        .filter(
          (o) => !until || (o.deadline !== undefined && o.deadline <= until),
        )
        .filter((o) => {
          if (!words.length) return true;
          const hay =
            `${o.title} ${o.host ?? ""} ${o.category ?? ""} ${o.subcategory ?? ""} ${(o.tags ?? []).join(" ")} ${o.summary ?? ""}`.toLowerCase();
          return words.every((w) => hay.includes(w));
        })
        .map((o) => ({ o, f: evaluate(fromOpportunity(o), profile) }))
        .filter(({ f }) =>
          fit === "any"
            ? true
            : fit === "qualify"
              ? f.status === "qualify"
              : f.status === "qualify" ||
                f.status === "almost" ||
                f.status === "unknown",
        )
        .sort(
          (a, b) =>
            FIT_STATUS[a.f.status].rank - FIT_STATUS[b.f.status].rank ||
            b.f.valueGbp - a.f.valueGbp,
        );
      const items = rows
        .slice(0, limit)
        .map(({ o }) => brief(o, profile, ctx.origin));
      return ok(
        { total: rows.length, items },
        rows.length
          ? "openapp_get_opportunity for details, or openapp_start_goal to go for one."
          : "Nothing matched. Try fit: 'any', fewer words, or another shelf.",
      );
    },
  );

  server.registerTool(
    "openapp_get_opportunity",
    {
      title: "Opportunity details",
      description:
        "Full details of one opportunity or earning stream: rules, prize or payouts, requirements, source link, and each fit check against the person's Profile.",
      inputSchema: { opportunityId: z.string().min(1).max(64) },
      annotations: READ,
    },
    async ({ opportunityId }) => {
      const res = await callApi<Opportunity>(
        ctx,
        `/opportunities/${opportunityId}`,
        (r) => handleGetOpportunity(r, opportunityId),
      );
      if (!res.ok) return failFrom(res, "opportunity");
      const o = res.data;
      const f = evaluate(fromOpportunity(o), await profileFor(ctx));
      return ok({
        ...brief(o, await profileFor(ctx), ctx.origin),
        summary: o.summary,
        eligibility: o.eligibility,
        format: o.format,
        location: o.location,
        sourceUrl: o.sourceUrl,
        checks: f.checks.map((c) => ({
          state: c.state,
          label: c.label,
          ...(c.fix ? { fix: c.fix } : {}),
        })),
        ...(o.stream
          ? {
              stream: {
                platform: o.stream.platform,
                payout: o.stream.payoutRule,
                requirements: o.stream.requirements.map((r) => r.label),
                youDo: o.stream.youDo,
                agentsDo: o.stream.agentsDo,
                automation: o.stream.automation,
                checkedOn: o.stream.checkedOn,
              },
            }
          : {}),
      });
    },
  );

  server.registerTool(
    "openapp_get_profile",
    {
      title: "Read the Profile",
      description:
        "The person's Profile: facts (role, age, city, country, team, company) and rules used to check eligibility.",
      annotations: READ,
    },
    async () => ok(await profileFor(ctx)),
  );

  server.registerTool(
    "openapp_update_profile",
    {
      title: "Update the Profile",
      description:
        "Change Profile facts or rules. Facts are merged; rules can be added or removed by id. Only save what the person told you.",
      inputSchema: {
        facts: z
          .object({
            name: z.string().max(80).optional(),
            role: z
              .enum(["student", "working", "business_owner", "other"])
              .optional(),
            age: z.number().int().min(13).max(120).optional(),
            city: z.string().max(80).optional(),
            country: z.string().max(80).optional(),
            teamSize: z.number().int().min(1).max(50).optional(),
            hasCompany: z.boolean().optional(),
          })
          .optional(),
        about: z.string().max(1000).optional(),
        addRules: z
          .array(
            z.object({
              kind: z.enum([
                "online_only",
                "near_me",
                "skip_topic",
                "free_text",
              ]),
              text: z
                .string()
                .max(200)
                .optional()
                .describe(
                  "City for near_me, topic for skip_topic, the rule for free_text",
                ),
              strength: z.enum(["must", "prefer"]).default("must"),
            }),
          )
          .max(10)
          .optional(),
        removeRuleIds: z.array(z.string()).max(20).optional(),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ facts, about, addRules, removeRuleIds }) => {
      const current = await profileFor(ctx);
      const now = new Date().toISOString();
      const rules = [
        ...current.rules.filter((r) => !(removeRuleIds ?? []).includes(r.id)),
        ...(addRules ?? []).map((r) => ({
          id: `rule_${crypto.randomUUID().slice(0, 8)}`,
          kind: r.kind,
          ...(r.text ? { text: r.text } : {}),
          strength: r.strength,
          source: "you" as const,
          status: "on" as const,
          createdAt: now,
        })),
      ];
      const saved = await writeFitProfile(createDb(), ctx.userId, {
        ...current,
        facts: { ...current.facts, ...(facts ?? {}) },
        ...(about !== undefined ? { about } : {}),
        rules: rules as Schema<"FitProfile">["rules"],
      });
      return ok(saved, "openapp_search_opportunities to see what now fits.");
    },
  );

  server.registerTool(
    "openapp_list_goals",
    {
      title: "List Goals",
      description:
        "The person's Goals (what they are going for) with status, due date and link.",
      inputSchema: {
        status: z
          .enum(["idea", "planned", "running", "paused", "done", "archived"])
          .optional(),
      },
      annotations: READ,
    },
    async ({ status }) => {
      const res = await callApi<{ items: Schema<"Goal">[] }>(
        ctx,
        "/goals",
        handleListGoals,
        {
          query: { status },
        },
      );
      if (!res.ok) return failFrom(res, "Goal");
      return ok(
        res.data.items.map((g) => ({
          id: g.id,
          title: g.title,
          status: g.status,
          dueOn: g.dueOn,
          opportunityId: g.opportunityId,
          url: `${ctx.origin}/goals/${g.id}`,
        })),
      );
    },
  );

  server.registerTool(
    "openapp_get_goal",
    {
      title: "Goal details",
      description:
        "One Goal with its success criteria, Tasks (who does each, status), latest outputs and approvals waiting for the person.",
      inputSchema: { goalId: z.string().min(1).max(64) },
      annotations: READ,
    },
    async ({ goalId }) => {
      const goal = await callApi<Schema<"Goal">>(ctx, `/goals/${goalId}`, (r) =>
        handleGetGoal(r, goalId),
      );
      if (!goal.ok) return failFrom(goal, "Goal");
      const [criteria, tasks, approvals] = await Promise.all([
        callApi<{ items: Schema<"Criterion">[] }>(
          ctx,
          `/goals/${goalId}/criteria`,
          (r) => handleListCriteria(r, goalId),
        ),
        callApi<{ items: Schema<"Task">[] }>(ctx, "/tasks", handleListTasks, {
          query: { goalId },
        }),
        callApi<{ items: Schema<"Approval">[] }>(
          ctx,
          "/approvals",
          handleListApprovals,
          { query: { status: "pending" } },
        ),
      ]);
      const taskList = tasks.ok ? tasks.data.items : [];
      const outputs = taskList.length
        ? await callApi<{ items: Schema<"Output">[] }>(
            ctx,
            "/outputs",
            handleListOutputs,
            {
              query: {
                taskId: taskList
                  .map((t) => t.id)
                  .slice(0, 50)
                  .join(","),
              },
            },
          )
        : null;
      const g = goal.data;
      return ok({
        id: g.id,
        title: g.title,
        status: g.status,
        dueOn: g.dueOn,
        target: g.target,
        progress: g.progress,
        url: `${ctx.origin}/goals/${g.id}`,
        criteria: criteria.ok
          ? criteria.data.items.map((c) => ({
              id: c.id,
              text: c.text,
              status: c.status,
            }))
          : [],
        tasks: taskList.map((t) => ({
          id: t.id,
          title: t.title,
          assignee: t.assignee,
          status: t.status,
          ...(t.estimatedCredits
            ? { estimatedCredits: t.estimatedCredits }
            : {}),
          ...(t.blockedReason ? { blockedReason: t.blockedReason } : {}),
        })),
        outputs: outputs?.ok
          ? outputs.data.items.slice(0, 10).map((o) => ({
              id: o.id,
              taskId: o.taskId,
              kind: o.kind,
              status: o.status,
              text: o.text?.slice(0, 600),
            }))
          : [],
        approvalsWaiting: approvals.ok
          ? approvals.data.items.map((a) => ({
              what: a.what,
              kind: a.kind,
              approveIn: `${ctx.origin}/approvals`,
            }))
          : [],
      });
    },
  );

  server.registerTool(
    "openapp_start_goal",
    {
      title: "Go for an opportunity",
      description:
        "Create a Goal from an opportunity or earning stream. Free: no credits are used. Agents start planning when the person opens it in Openapp or when you call openapp_plan_goal.",
      inputSchema: {
        opportunityId: z.string().min(1).max(64),
        title: z
          .string()
          .max(120)
          .optional()
          .describe(
            "Defaults to 'Win <opportunity>' or 'Earn from <platform>'",
          ),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ opportunityId, title }) => {
      const res = await callApi<Opportunity>(
        ctx,
        `/opportunities/${opportunityId}`,
        (r) => handleGetOpportunity(r, opportunityId),
      );
      if (!res.ok) return failFrom(res, "opportunity");
      const o = res.data;
      const existing = await callApi<{ items: Schema<"Goal">[] }>(
        ctx,
        "/goals",
        handleListGoals,
      );
      const dup = existing.ok
        ? existing.data.items.find(
            (g) => g.opportunityId === o.id && g.status !== "archived",
          )
        : undefined;
      if (dup)
        return ok(
          {
            alreadyExists: true,
            goalId: dup.id,
            url: `${ctx.origin}/goals/${dup.id}`,
          },
          "openapp_get_goal to see where it stands.",
        );
      const due =
        o.deadline ??
        new Date(Date.now() + (o.stream ? 90 : 30) * 86_400_000).toISOString();
      const created = await callApi<Schema<"Goal">>(
        ctx,
        "/goals",
        handleCreateGoal,
        {
          body: {
            title: (
              title ??
              (o.stream ? `Earn from ${o.stream.platform}` : `Win ${o.title}`)
            ).slice(0, 120),
            target: {
              value: o.value ? Math.max(1, o.value.amount / 100) : 1,
              unit: o.value?.currency ?? "win",
            },
            dueOn: due.slice(0, 10),
            opportunityId: o.id,
          },
        },
      );
      if (!created.ok) return failFrom(created, "Goal");
      const goal = created.data;
      if (o.stream) {
        const texts = [
          ...o.stream.requirements.map((r) => r.label),
          `First payout from ${o.stream.platform}`,
        ].slice(0, 8);
        for (const text of texts)
          await callApi(
            ctx,
            `/goals/${goal.id}/criteria`,
            (r) => handleCreateCriterion(r, goal.id),
            {
              body: { text: text.slice(0, 200) },
            },
          );
      }
      return ok(
        {
          goalId: goal.id,
          title: goal.title,
          dueOn: goal.dueOn,
          url: `${ctx.origin}/goals/${goal.id}`,
        },
        "Tell the person the link. To have agents plan the Tasks now, call openapp_plan_goal (uses credits).",
      );
    },
  );

  server.registerTool(
    "openapp_plan_goal",
    {
      title: "Plan a Goal with agents",
      description:
        "Agents break a Goal into Tasks tied to its criteria. Uses credits (metered AI use), so pass confirm: true only after the person agrees.",
      inputSchema: {
        goalId: z.string().min(1).max(64),
        confirm: z
          .boolean()
          .default(false)
          .describe("true only after the person said yes to spending credits"),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ goalId, confirm }) => {
      if (!confirm) return needConfirm("Planning uses credits.");
      const res = await callApi<{ tasks?: Schema<"Task">[] }>(
        ctx,
        `/goals/${goalId}/plan`,
        (r) => handlePlanGoal(r, goalId),
        {
          body: {},
        },
      );
      if (!res.ok) return failFrom(res, "Goal");
      return ok(
        res.data,
        "openapp_get_goal to see the Tasks; openapp_run_task to run one.",
      );
    },
  );

  server.registerTool(
    "openapp_run_task",
    {
      title: "Run a Task",
      description:
        "An agent does one Task and saves a draft output. Agents prepare; they never post, pay or accept terms. Uses credits, so pass confirm: true only after the person agrees.",
      inputSchema: {
        taskId: z.string().min(1).max(64),
        confirm: z
          .boolean()
          .default(false)
          .describe("true only after the person said yes to spending credits"),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ taskId, confirm }) => {
      if (!confirm) return needConfirm("Running a Task uses credits.");
      const res = await callApi(
        ctx,
        `/tasks/${taskId}/run`,
        (r) => handleRunTask(r, taskId),
        { body: {} },
      );
      if (!res.ok) return failFrom(res, "Task");
      return ok(
        res.data,
        "openapp_get_goal to read the output. Anything that posts, pays or signs waits for the person in Openapp.",
      );
    },
  );

  server.registerTool(
    "openapp_find_work",
    {
      title: "Find work or people (Get hired)",
      description:
        "Search the Get hired marketplace: open jobs to apply for, or people to hire. Read only.",
      inputSchema: {
        find: z.enum(["jobs", "people"]),
        query: z.string().max(120).optional(),
        limit: z.number().int().min(1).max(25).default(10),
      },
      annotations: READ,
    },
    async ({ find, query, limit }) => {
      const words = (query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
      const match = (s: string) =>
        words.every((w) => s.toLowerCase().includes(w));
      if (find === "people") {
        const res = await callApi<{ items: Schema<"Talent">[] }>(
          ctx,
          "/talent",
          market.listTalent,
          {
            query: { q: query },
          },
        );
        if (!res.ok) return failFrom(res, "person");
        return ok(
          res.data.items.slice(0, limit).map((t) => ({
            id: t.id,
            name: t.name,
            headline: t.headline,
            skills: t.skills?.slice(0, 8),
            rate: money(t.rate),
            url: `${ctx.origin}/get-hired/people/${t.id}`,
          })),
        );
      }
      const res = await callApi<{ items: Schema<"Job">[] }>(
        ctx,
        "/jobs",
        market.listJobs,
        { query: { status: "open" } },
      );
      if (!res.ok) return failFrom(res, "job");
      const jobs = res.data.items.filter((j) =>
        match(
          `${j.title} ${j.business ?? ""} ${j.category ?? ""} ${(j.skills ?? []).join(" ")}`,
        ),
      );
      return ok(
        jobs.slice(0, limit).map((j) => ({
          id: j.id,
          title: j.title,
          business: j.business,
          pay: money(j.price),
          skills: j.skills?.slice(0, 8),
          mine: j.mine,
          url: `${ctx.origin}/opportunities/${j.id}`,
        })),
        "openapp_messages to talk to people; openapp_apply_job to apply (needs the person's yes).",
      );
    },
  );

  server.registerTool(
    "openapp_apply_job",
    {
      title: "Apply for a job",
      description:
        "Send an application to a Get hired job with a short note. It reaches the business, so pass confirm: true only after the person approved the note.",
      inputSchema: {
        jobId: z.string().min(1).max(64),
        note: z.string().max(1000).optional(),
        confirm: z.boolean().default(false),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    async ({ jobId, note, confirm }) => {
      if (!confirm) return needConfirm("An application reaches the business.");
      const res = await callApi(
        ctx,
        `/jobs/${jobId}/apply`,
        (r) => market.apply(r, jobId),
        {
          body: note ? { note } : {},
        },
      );
      return res.ok ? ok(res.data) : failFrom(res, "job");
    },
  );

  server.registerTool(
    "openapp_messages",
    {
      title: "Read messages",
      description:
        "Get hired conversations with unread counts, or one conversation's messages when conversationId is given.",
      inputSchema: { conversationId: z.string().max(64).optional() },
      annotations: READ,
    },
    async ({ conversationId }) => {
      if (conversationId) {
        const res = await callApi(
          ctx,
          `/conversations/${conversationId}`,
          (r) => market.getConversation(r, conversationId),
        );
        return res.ok ? ok(res.data) : failFrom(res, "conversation");
      }
      const res = await callApi(
        ctx,
        "/conversations",
        market.listConversations,
      );
      return res.ok ? ok(res.data) : failFrom(res, "conversation");
    },
  );

  server.registerTool(
    "openapp_send_message",
    {
      title: "Send a message",
      description:
        "Send a message in a Get hired conversation as the person. Show them the exact text first; pass confirm: true only after they approve it.",
      inputSchema: {
        conversationId: z.string().min(1).max(64),
        text: z.string().min(1).max(2000),
        confirm: z.boolean().default(false),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: true,
      },
    },
    async ({ conversationId, text, confirm }) => {
      if (!confirm) return needConfirm("A message reaches another person.");
      const res = await callApi(
        ctx,
        `/conversations/${conversationId}/messages`,
        (r) => market.sendMessage(r, conversationId),
        { body: { text } },
      );
      return res.ok ? ok(res.data) : failFrom(res, "conversation");
    },
  );
}
