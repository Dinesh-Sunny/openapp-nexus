// One Workroom store per Goal (Zustand vanilla store, created by the provider
// so nothing is shared across requests). Pages, the sidebar and the main
// agent all read and change the same Workroom through it.

import { z } from "zod";
import { type PersistStorage, persist } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { type AgentSettings, upsertAgent } from "./agent-settings.ts";
import type { Workroom } from "./kit.ts";
import { applyChange, type Change } from "./patch.ts";

export type ActivityEntry = {
  at: string;
  who: "you" | "agent";
  label: string;
  undo?: Workroom;
};
export type WorkroomState = {
  goalId: string;
  goal: Schema<"Goal"> | null;
  room: Workroom | null;
  phase: "loading" | "writing" | "ready" | "error";
  error?: string;
  activity: ActivityEntry[];
  /** The item open in the side panel, if any. */
  selected: { sectionId: string; itemId: string } | null;
  select: (selected: WorkroomState["selected"]) => void;
  load: (facts: Schema<"FitFacts">) => Promise<void>;
  apply: (changes: Change[], who: ActivityEntry["who"]) => string | null;
  undo: (at: string) => void;
  /** Save one agent's settings (Agents page) with an Activity line and Undo. */
  saveAgent: (agent: AgentSettings, label: string) => void;
};

/** Setup answers kept in this tab by Commit for the first write of a Workroom. */
export const setupKey = (goalId: string) => `openapp:goal-setup:${goalId}`;

function readSetup(goalId: string): Schema<"GoalInputs"> {
  try {
    return (
      JSON.parse(window.sessionStorage.getItem(setupKey(goalId)) ?? "{}") ?? {}
    );
  } catch {
    return {};
  }
}

// Activity survives reloads (persist middleware). Stored values are checked
// with zod before use, as the persist docs advise for production storage.
const activitySchema = z.object({
  activity: z
    .array(
      z.object({
        at: z.string(),
        who: z.enum(["you", "agent"]),
        label: z.string(),
        undo: z.unknown().optional(),
      }),
    )
    .max(50),
});
type Persisted = { activity: ActivityEntry[] };

function activityStorage(): PersistStorage<Persisted> {
  return {
    getItem: (name) => {
      try {
        const parsed = JSON.parse(window.localStorage.getItem(name) ?? "null");
        const checked = activitySchema.safeParse(parsed?.state);
        return checked.success
          ? { state: checked.data as Persisted, version: parsed.version }
          : null;
      } catch {
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        window.localStorage.setItem(name, JSON.stringify(value));
      } catch {
        // Storage full or blocked: Activity stays for this visit only.
      }
    },
    removeItem: (name) => window.localStorage.removeItem(name),
  };
}

export function createWorkroomStore(goalId: string) {
  const save = (room: Workroom) =>
    void client.PUT("/goals/{goalId}/workroom", {
      params: { path: { goalId } },
      body: room,
    });
  return createStore<WorkroomState>()(
    persist(
      (set, get) => ({
        goalId,
        goal: null,
        room: null,
        phase: "loading",
        activity: [],
        selected: null,
        select(selected) {
          set({ selected });
        },
        async load(facts) {
          if (get().room) return;
          try {
            const { data: goal } = await client.GET("/goals/{goalId}", {
              params: { path: { goalId } },
            });
            if (!goal)
              return void set({
                phase: "error",
                error: "We could not load this Goal.",
              });
            set({ goal });
            const existing = await client.GET("/goals/{goalId}/workroom", {
              params: { path: { goalId } },
            });
            if (existing.data)
              return void set({ room: existing.data, phase: "ready" });
            set({ phase: "writing" });
            const { data } = await client.POST(
              "/goals/{goalId}/workroom/generate",
              {
                params: { path: { goalId } },
                body: {
                  title: goal.title,
                  opportunityId: goal.opportunityId,
                  dueOn: goal.dueOn,
                  inputs: { ...goal.inputs, ...readSetup(goalId) },
                  facts,
                },
              },
            );
            if (!data)
              return void set({
                phase: "error",
                error: "The agent could not write your Workroom.",
              });
            save(data);
            set({
              room: data,
              phase: "ready",
              activity: [
                {
                  at: new Date().toISOString(),
                  who: "agent",
                  label: "Wrote this Workroom",
                },
              ],
            });
          } catch {
            set({
              phase: "error",
              error:
                "We could not reach Openapp. Check your connection and try again.",
            });
          }
        },
        apply(changes, who) {
          const before = get().room;
          if (!before) return "Nothing to change yet.";
          let next = before;
          for (const change of changes) {
            const result = applyChange(next, change);
            if ("error" in result) return result.error;
            next = result.workroom;
          }
          save(next);
          const entries = changes.map((c, i) => ({
            at: new Date(Date.now() + i).toISOString(),
            who,
            label: c.label,
            undo: i === 0 ? before : undefined,
          }));
          set({
            room: next,
            activity: [...entries.reverse(), ...get().activity].slice(0, 50),
          });
          return null;
        },
        saveAgent(agent, label) {
          const before = get().room;
          if (!before) return;
          const next = upsertAgent(before, agent);
          save(next);
          set({
            room: next,
            activity: [
              {
                at: new Date().toISOString(),
                who: "you" as const,
                label,
                undo: before,
              },
              ...get().activity,
            ].slice(0, 50),
          });
        },
        undo(at) {
          const entry = get().activity.find((e) => e.at === at);
          if (!entry?.undo) return;
          save(entry.undo);
          set({
            room: entry.undo,
            activity: [
              {
                at: new Date().toISOString(),
                who: "you",
                label: `Undid: ${entry.label}`,
              },
              ...get().activity.map((e) =>
                e.at === at ? { ...e, undo: undefined } : e,
              ),
            ],
          });
        },
      }),
      {
        name: `openapp:workroom-activity:${goalId}`,
        storage: activityStorage(),
        partialize: (state) => ({ activity: state.activity }),
        // Rehydrated by the provider after mount, so server and client render the same first.
        skipHydration: true,
      },
    ),
  );
}

export type WorkroomStore = ReturnType<typeof createWorkroomStore>;
