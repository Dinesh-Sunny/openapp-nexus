// How each agent on a Goal works (canvas Agents + V2Agent): instructions,
// speed, autonomy, schedules, skills, tools, connections, channels,
// subagents and memory. Pure: defaults and edits, no I/O.
import type { Schema } from "../../../lib/api/index.ts";
import type { Item, Workroom } from "./kit.ts";

export type AgentSettings = Schema<"WorkroomAgent">;
export type Channel = NonNullable<AgentSettings["channels"]>[number];

export const agentKey = (name: string) => name.trim().toLowerCase();

/** Every agent can do these; the ones that send or spend always ask first. */
export const BASE_TOOLS: NonNullable<AgentSettings["tools"]> = [
  { id: "web_search", label: "Search the web", on: true },
  { id: "read_page", label: "Read a page", on: true },
  { id: "draft_doc", label: "Draft a document", on: true },
  { id: "send_email", label: "Send email", needsYes: true, on: false },
  { id: "submit_form", label: "Submit a form", needsYes: true, on: false },
];

export const CHANNEL_LABEL: Record<Channel, string> = {
  workroom: "Workroom",
  whatsapp: "WhatsApp",
  email: "Email",
  slack: "Slack",
};

/** What an agent starts with before the owner changes anything. */
export function defaultAgent(name: string, item?: Item): AgentSettings {
  return {
    key: agentKey(name),
    name,
    instructions: item?.detail
      ? `${item.detail}. Cite a source for every fact. Ask before guessing.`
      : "Do the Task you are handed. Cite a source for every fact. Ask before guessing.",
    speed: "fast",
    autonomy: "ask_first",
    schedules: [],
    skills: [],
    tools: BASE_TOOLS,
    connections: [],
    channels: ["workroom"],
    subagents: [],
    escalateTo: "you",
    memory: [],
  };
}

export function findAgent(
  room: Workroom | null,
  name: string,
  item?: Item,
): { settings: AgentSettings; saved: boolean } {
  const saved = room?.agentSettings?.find((a) => a.key === agentKey(name));
  return saved
    ? { settings: saved, saved: true }
    : { settings: defaultAgent(name, item), saved: false };
}

/** Insert or replace one agent's settings. */
export function upsertAgent(room: Workroom, next: AgentSettings): Workroom {
  const rest = (room.agentSettings ?? []).filter((a) => a.key !== next.key);
  return { ...room, agentSettings: [...rest, next] };
}

/** Free actions alone only after 3 approvals the owner agreed to. */
export const FREE_ACTIONS_AFTER = 3;

export function newId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}
