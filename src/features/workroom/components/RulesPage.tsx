"use client";

// Goal rules (in the same calm list + detail style as Activity and Memory):
// what every agent on this Goal must never do without your yes, and what it
// must always do. Add, edit or remove a rule; Openapp's own safety rules are
// fixed. Every change lands in Activity with Undo.
import {
  BanIcon,
  CheckCircle2Icon,
  LockIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { newId } from "../lib/agent-settings.ts";
import type { Change } from "../lib/patch.ts";
import { useWorkroom, useWorkroomStore } from "./WorkroomProvider.tsx";

type Kind = "Don't" | "Do";

const SAFETY = "Openapp safety rule";

function split(title: string): { kind: Kind; text: string } {
  const m = /^(Do|Don't):\s*(.*)$/.exec(title);
  return m
    ? { kind: m[1] as Kind, text: m[2] ?? "" }
    : { kind: "Do", text: title };
}

export function RulesPage() {
  const room = useWorkroom((s) => s.room);
  const store = useWorkroomStore();
  const section = room?.sections.find((s) => s.kind === "rules");
  const [kind, setKind] = useState<Kind>("Don't");
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!section) return null;
  const rules = section.items.map((it) => ({ ...it, ...split(it.title) }));
  const apply = (changes: Change[]) =>
    setError(store?.getState().apply(changes, "you") ?? null);
  const add = (e: FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    apply([
      {
        op: "add_item",
        sectionId: section.id,
        item: { id: newId("r"), title: `${kind}: ${t}`, source: "You added" },
        label: `Add rule ${kind}: ${t}`,
      },
    ]);
    setText("");
  };
  const groups: {
    kind: Kind;
    title: string;
    hint: string;
    Icon: typeof BanIcon;
  }[] = [
    {
      kind: "Don't",
      title: "Never without your yes",
      hint: "Agents stop and ask first.",
      Icon: BanIcon,
    },
    {
      kind: "Do",
      title: "Always",
      hint: "Agents follow these on every run.",
      Icon: CheckCircle2Icon,
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={add}
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-2"
      >
        <div className="flex rounded-full bg-muted p-0.5">
          {(["Don't", "Do"] as const).map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={cn(
                "motion-colors focus-ring min-h-8 rounded-full px-3 text-xs font-medium",
                kind === k
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              {k}
            </button>
          ))}
        </div>
        <input
          aria-label="New rule"
          value={text}
          maxLength={130}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            kind === "Do"
              ? "e.g. cite a source for every fact"
              : "e.g. post on my behalf"
          }
          className="focus-ring min-h-10 min-w-48 flex-1 rounded-full bg-transparent px-3 text-sm"
        />
        <Button
          type="submit"
          size="sm"
          className="rounded-full"
          disabled={!text.trim()}
        >
          <PlusIcon aria-hidden />
          Add rule
        </Button>
      </form>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      {groups.map((g) => {
        const list = rules.filter((r) => r.kind === g.kind);
        return (
          <section key={g.kind} className="flex flex-col gap-1">
            <h3 className="flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium">
              <g.Icon
                className={cn(
                  "size-3.5",
                  g.kind === "Don't" ? "text-highlight" : "text-chart-3",
                )}
                aria-hidden
              />
              {g.title}
              <span className="tabular-nums text-muted-foreground">
                {list.length}
              </span>
              <span className="ml-auto font-normal text-muted-foreground">
                {g.hint}
              </span>
            </h3>
            {list.length === 0 ? (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                None yet.
              </p>
            ) : (
              <ul className="flex flex-col rounded-xl border border-border bg-card">
                {list.map((r) => {
                  const fixed = r.source === SAFETY;
                  return (
                    <li
                      key={r.id}
                      className="group flex items-center gap-3 border-t border-border px-3 py-2.5 first:border-t-0"
                    >
                      {editing === r.id ? (
                        <input
                          aria-label="Edit rule"
                          // biome-ignore lint/a11y/noAutofocus: opened by the user's own click
                          autoFocus
                          defaultValue={r.text}
                          maxLength={130}
                          onBlur={(e) => {
                            const t = e.target.value.trim();
                            if (t && t !== r.text)
                              apply([
                                {
                                  op: "update_item",
                                  sectionId: section.id,
                                  itemId: r.id,
                                  item: { id: r.id, title: `${r.kind}: ${t}` },
                                  label: `Edit rule ${r.kind}: ${t}`,
                                },
                              ]);
                            setEditing(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter")
                              (e.target as HTMLInputElement).blur();
                            if (e.key === "Escape") setEditing(null);
                          }}
                          className="focus-ring min-h-9 flex-1 rounded-md border border-primary bg-background px-2 text-sm"
                        />
                      ) : (
                        <button
                          type="button"
                          disabled={fixed}
                          onClick={() => setEditing(r.id)}
                          className="focus-ring min-w-0 flex-1 rounded-md text-left text-sm font-medium enabled:hover:underline enabled:hover:decoration-dotted"
                        >
                          {r.text}
                        </button>
                      )}
                      <span className="hidden shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground @2xl:inline">
                        {r.source ?? "Suggested by the agent"}
                      </span>
                      {fixed ? (
                        <LockIcon
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-label="Fixed: Openapp always keeps this rule"
                        />
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Remove rule: ${r.text}`}
                          onClick={() =>
                            apply([
                              {
                                op: "remove_item",
                                sectionId: section.id,
                                itemId: r.id,
                                label: `Remove rule ${r.kind}: ${r.text}`,
                              },
                            ])
                          }
                        >
                          <Trash2Icon aria-hidden />
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
