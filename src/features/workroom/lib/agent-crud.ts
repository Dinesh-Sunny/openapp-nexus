// The agent's own page (Vercel Eve style): every part of an agent as a
// section you can list, add, edit and remove. Pure helpers, no I/O.
import {
  type AgentSettings,
  BASE_TOOLS,
  CHANNEL_LABEL,
  defaultAgent,
  newId,
} from "./agent-settings.ts";

export type Tool = NonNullable<AgentSettings["tools"]>[number];
export type Connection = NonNullable<AgentSettings["connections"]>[number];
export type Subagent = NonNullable<AgentSettings["subagents"]>[number];
export type Schedule = NonNullable<AgentSettings["schedules"]>[number];

export type SectionKey =
  | "overview"
  | "instructions"
  | "model"
  | "permissions"
  | "tools"
  | "skills"
  | "connections"
  | "subagents"
  | "schedules"
  | "channels"
  | "memory"
  | "runs";

export type SectionMeta = {
  key: SectionKey;
  label: string;
  /** The file it would be in an Eve agent folder, shown small. */
  file: string;
  group: "Agent" | "Abilities" | "Triggers" | "Knowledge" | "Observe";
};

export const SECTIONS: SectionMeta[] = [
  { key: "overview", label: "Overview", file: "agent", group: "Agent" },
  {
    key: "instructions",
    label: "Instructions",
    file: "instructions.md",
    group: "Agent",
  },
  { key: "model", label: "Model", file: "model", group: "Agent" },
  {
    key: "permissions",
    label: "Permissions",
    file: "permissions",
    group: "Agent",
  },
  { key: "tools", label: "Tools", file: "tools/", group: "Abilities" },
  { key: "skills", label: "Skills", file: "skills/", group: "Abilities" },
  {
    key: "connections",
    label: "Connections",
    file: "connections/",
    group: "Abilities",
  },
  {
    key: "subagents",
    label: "Subagents",
    file: "subagents/",
    group: "Abilities",
  },
  {
    key: "schedules",
    label: "Schedules",
    file: "schedules/",
    group: "Triggers",
  },
  { key: "channels", label: "Channels", file: "channels/", group: "Triggers" },
  { key: "memory", label: "Memory", file: "memory/", group: "Knowledge" },
  { key: "runs", label: "Runs", file: "runs", group: "Observe" },
];

export function sectionKey(value: string | null | undefined): SectionKey {
  return SECTIONS.find((s) => s.key === value)?.key ?? "overview";
}

/** Count shown beside each section in the side list (undefined = none). */
export function sectionCount(
  a: AgentSettings,
  key: SectionKey,
  runs = 0,
): number | undefined {
  switch (key) {
    case "tools":
      return (a.tools ?? []).filter((t) => t.on).length;
    case "skills":
      return (a.skills ?? []).length;
    case "connections":
      return (a.connections ?? []).length;
    case "subagents":
      return (a.subagents ?? []).length;
    case "schedules":
      return (a.schedules ?? []).length;
    case "channels":
      return (a.channels ?? ["workroom"]).length;
    case "memory":
      return (a.memory ?? []).length;
    case "runs":
      return runs;
    default:
      return undefined;
  }
}

// ---------- list edits ----------

type WithId = { id: string };

export function updateById<T extends WithId>(
  list: readonly T[],
  id: string,
  patch: Partial<T>,
): T[] {
  return list.map((x) => (x.id === id ? { ...x, ...patch } : x));
}

export function removeById<T extends WithId>(
  list: readonly T[],
  id: string,
): T[] {
  return list.filter((x) => x.id !== id);
}

/** Skills are plain names: rename keeps the order, ignores duplicates. */
export function renameSkill(
  skills: readonly string[],
  from: string,
  to: string,
): string[] {
  const next = to.trim();
  if (!next || (next !== from && skills.includes(next))) return [...skills];
  return skills.map((s) => (s === from ? next : s));
}

export function addSkill(skills: readonly string[], name: string): string[] {
  const next = name.trim();
  return !next || skills.includes(next) ? [...skills] : [...skills, next];
}

const MONEY = /pay|spend|buy|book|charge|purchase/i;
const SENDS = /send|post|submit|publish|email|message|reply/i;

/**
 * A tool the owner adds. Anything that spends, sends, posts or submits
 * always asks first (rule R25), whatever the owner picked.
 */
export function newTool(label: string, asksFirst: boolean): Tool {
  const forced = MONEY.test(label) || SENDS.test(label);
  return {
    id: newId("tool"),
    label: label.trim(),
    needsYes: asksFirst || forced,
    on: true,
  };
}

/** Whether a tool's "asks first" can be switched off by the owner. */
export function askLocked(tool: Pick<Tool, "label" | "id">): boolean {
  return (
    MONEY.test(tool.label) ||
    SENDS.test(tool.label) ||
    MONEY.test(tool.id) ||
    SENDS.test(tool.id)
  );
}

/** Built-in tools can be switched off but not deleted or renamed. */
export const isBuiltInTool = (tool: Pick<Tool, "id">) =>
  BASE_TOOLS.some((b) => b.id === tool.id);

export const EVERY_LABEL: Record<Schedule["every"], string> = {
  day: "Every day",
  weekday: "Every weekday",
  week: "Every week",
};

export function scheduleLine(s: Schedule): string {
  return `${EVERY_LABEL[s.every]} at ${s.at}`;
}

/** Instructions differ from what the agent started with. */
export function instructionsChanged(a: AgentSettings): boolean {
  return (
    (a.instructions ?? "").trim() !==
    (defaultAgent(a.name).instructions ?? "").trim()
  );
}

export const ALL_CHANNELS = Object.keys(CHANNEL_LABEL) as NonNullable<
  AgentSettings["channels"]
>;

/** Most items each part of an agent may hold (from the API contract). */
export const MAX = {
  schedules: 5,
  skills: 12,
  tools: 12,
  connections: 12,
  subagents: 6,
  memory: 30,
} as const;

// ---------- permissions ----------

export type ToolLevel = "alone" | "asks" | "never";

export const LEVEL_LABEL: Record<ToolLevel, string> = {
  alone: "On its own",
  asks: "Asks first",
  never: "Never",
};

export function toolLevel(t: Pick<Tool, "on" | "needsYes">): ToolLevel {
  if (!t.on) return "never";
  return t.needsYes ? "asks" : "alone";
}

/** Set a tool's level; red-line tools can't be set to "On its own". */
export function setToolLevel(
  tools: readonly Tool[],
  id: string,
  level: ToolLevel,
): Tool[] {
  return tools.map((t) => {
    if (t.id !== id) return t;
    if (level === "never") return { ...t, on: false };
    const locked = askLocked(t);
    return { ...t, on: true, needsYes: level === "asks" || locked };
  });
}

/** How many times each tool was called across runs. */
export function toolCalls(
  runs: readonly { steps?: { tool?: string }[] }[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of runs)
    for (const s of r.steps ?? [])
      if (s.tool) out[s.tool] = (out[s.tool] ?? 0) + 1;
  return out;
}

export function callsFor(calls: Record<string, number>, t: Tool): number {
  return (calls[t.id] ?? 0) + (t.label !== t.id ? (calls[t.label] ?? 0) : 0);
}

// ---------- schedules ----------

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * The next time a schedule starts a run, local time. "week" runs on
 * Mondays. Null when paused or past its end date.
 */
export function nextRun(s: Schedule, now = new Date()): Date | null {
  if (s.paused) return null;
  const [h, m] = s.at.split(":").map(Number);
  for (let i = 0; i < 8; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    d.setHours(h ?? 0, m ?? 0, 0, 0);
    if (d <= now) continue;
    const day = d.getDay();
    if (s.every === "weekday" && (day === 0 || day === 6)) continue;
    if (s.every === "week" && day !== 1) continue;
    if (s.until && ymd(d) > s.until) return null;
    return d;
  }
  return null;
}

/** Upcoming runs of all schedules, soonest first. */
export function upcoming(
  list: readonly Schedule[],
  now = new Date(),
  n = 5,
): { schedule: Schedule; at: Date }[] {
  const out: { schedule: Schedule; at: Date }[] = [];
  for (const s of list) {
    let from = now;
    for (let k = 0; k < n; k++) {
      const at = nextRun(s, from);
      if (!at) break;
      out.push({ schedule: s, at });
      from = at;
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, n);
}

// ---------- libraries to pick from ----------

/** Know-how most agents on a competition Goal can use. */
export const SKILL_LIBRARY: { name: string; use: string }[] = [
  {
    name: "Read the rules",
    use: "Finds deadlines, limits and judging criteria",
  },
  { name: "Find past winners", use: "Looks up earlier winning entries" },
  { name: "Check eligibility", use: "Checks you meet every entry rule" },
  { name: "Summarise a page", use: "Turns a long page into five lines" },
  { name: "Draft an entry", use: "Writes a first draft in your voice" },
  { name: "Track deadlines", use: "Keeps every date in one list" },
];

/** Accounts people most often link. */
export const APP_LIBRARY: string[] = [
  "Gmail",
  "Google Drive",
  "GitHub",
  "Slack",
  "Notion",
  "LinkedIn",
];
