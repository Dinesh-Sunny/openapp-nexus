"use client";

// One agent's own page (Vercel Eve style): a side list of everything the
// agent is made of, and the chosen part on the right where you can add,
// edit and remove. Every save lands in the Workroom with an Activity line
// and Undo. Built from our own components; nothing bought.
import {
  ArrowLeftIcon,
  BotIcon,
  BrainIcon,
  CalendarClockIcon,
  CheckIcon,
  ChevronDownIcon,
  CpuIcon,
  FileTextIcon,
  LayoutGridIcon,
  LockIcon,
  type LucideIcon,
  MessagesSquareIcon,
  PencilIcon,
  PlugIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
  Trash2Icon,
  UsersIcon,
  WaypointsIcon,
  WrenchIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { AppLogo } from "@/components/brand/AppLogo";
import { PoweredByFireworks } from "@/components/brand/PoweredByFireworks";
import { openRight } from "@/components/shell/panel-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  AGENT_MODELS,
  agentModel,
  type CatalogModel,
  costLevel,
  DEFAULT_AGENT_MODEL,
  TIER_LABEL,
} from "@/lib/ai/catalog";
import { cn } from "@/lib/utils";
import {
  ALL_CHANNELS,
  APP_LIBRARY,
  addSkill,
  askLocked,
  callsFor,
  EVERY_LABEL,
  instructionsChanged,
  isBuiltInTool,
  LEVEL_LABEL,
  MAX,
  newTool,
  nextRun,
  removeById,
  renameSkill,
  type Schedule,
  SECTIONS,
  type SectionKey,
  SKILL_LIBRARY,
  sectionCount,
  setToolLevel,
  type Tool,
  type ToolLevel,
  toolCalls,
  toolLevel,
  upcoming,
  updateById,
} from "../lib/agent-crud.ts";
import {
  type AgentSettings,
  CHANNEL_LABEL,
  defaultAgent,
  FREE_ACTIONS_AFTER,
  newId,
} from "../lib/agent-settings.ts";
import {
  formatMs,
  formatTokens,
  type Run,
  runDuration,
  runTrigger,
  STATUS_LABEL,
  TRIGGER_LABEL,
  tokenTotals,
} from "../lib/runs.ts";
import {
  ActivityLog,
  AgentMark,
  AgentMonitor,
  AutonomyDial,
  type CrewStatus,
  MemoryPanel,
  StatusChip,
} from "./AgentViews.tsx";
import { useWorkroom, useWorkroomStore } from "./WorkroomProvider.tsx";

const ICON: Record<SectionKey, LucideIcon> = {
  overview: LayoutGridIcon,
  instructions: FileTextIcon,
  model: CpuIcon,
  permissions: ShieldCheckIcon,
  tools: WrenchIcon,
  skills: SparklesIcon,
  connections: PlugIcon,
  subagents: UsersIcon,
  schedules: CalendarClockIcon,
  channels: MessagesSquareIcon,
  memory: BrainIcon,
  runs: WaypointsIcon,
};

// ---------- saving with undo ----------

type Undoable = { text: string; label: string } | null;

function useAgentSave(agent: AgentSettings) {
  const store = useWorkroomStore();
  return (patch: Partial<AgentSettings>, label: string) =>
    store
      ?.getState()
      .saveAgent({ ...agent, ...patch }, `${agent.name}: ${label}`);
}

/** A quiet bar after a removal, with Undo, until the next change. */
function UndoBar({ offer, onClose }: { offer: Undoable; onClose: () => void }) {
  const undo = useWorkroom((s) => s.undo);
  const activity = useWorkroom((s) => s.activity);
  if (!offer) return null;
  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm"
    >
      <span className="min-w-0 flex-1 truncate">{offer.text}</span>
      <Button
        variant="ghost"
        size="sm"
        className="min-h-11"
        onClick={() => {
          const entry = activity.find((a) => a.label.endsWith(offer.label));
          if (entry) undo(entry.at);
          onClose();
        }}
      >
        Undo
      </Button>
    </div>
  );
}

// ---------- forms ----------

type Values = Record<string, string | boolean>;
type Field = {
  name: string;
  label: string;
  kind: "text" | "textarea" | "select" | "time" | "date" | "check";
  options?: { value: string; label: string }[];
  placeholder?: string;
  required?: boolean;
  /** For "check": forced on by the other values, shown locked. */
  forcedOn?: (v: Values) => boolean;
  hint?: string;
};

function FieldForm({
  fields,
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  fields: Field[];
  initial: Values;
  submitLabel: string;
  onSubmit: (v: Values) => void;
  onCancel: () => void;
}) {
  const [v, setV] = useState<Values>(initial);
  const missing = fields.some(
    (f) => f.required && !String(v[f.name] ?? "").trim(),
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (missing) return;
    onSubmit(v);
  };
  const set = (name: string, value: string | boolean) =>
    setV((x) => ({ ...x, [name]: value }));
  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
      className="flex flex-col gap-3 rounded-xl border border-primary/40 bg-card p-3"
    >
      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
        {fields.map((f) => {
          const id = `f-${f.name}`;
          if (f.kind === "check") {
            const forced = f.forcedOn?.(v) ?? false;
            return (
              <label
                key={f.name}
                htmlFor={id}
                className="flex min-h-11 items-center gap-2 text-sm @2xl:col-span-2"
              >
                <input
                  id={id}
                  type="checkbox"
                  className="focus-ring size-4 accent-primary"
                  checked={forced || v[f.name] === true}
                  disabled={forced}
                  onChange={(e) => set(f.name, e.target.checked)}
                />
                {f.label}
                {forced ? (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <LockIcon className="size-3" aria-hidden />
                    {f.hint}
                  </span>
                ) : null}
              </label>
            );
          }
          const wide = f.kind === "textarea" || f.kind === "text";
          return (
            <label
              key={f.name}
              htmlFor={id}
              className={cn(
                "flex flex-col gap-1 text-xs text-muted-foreground",
                wide && fields.length > 2 ? "@2xl:col-span-2" : undefined,
              )}
            >
              {f.label}
              {f.kind === "textarea" ? (
                <Textarea
                  id={id}
                  rows={3}
                  value={String(v[f.name] ?? "")}
                  placeholder={f.placeholder}
                  onChange={(e) => set(f.name, e.target.value)}
                  className="text-sm text-foreground"
                />
              ) : f.kind === "select" ? (
                <NativeSelect
                  id={id}
                  value={String(v[f.name] ?? "")}
                  onChange={(e) => set(f.name, e.target.value)}
                  className="text-foreground"
                >
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </NativeSelect>
              ) : (
                <Input
                  id={id}
                  type={f.kind}
                  value={String(v[f.name] ?? "")}
                  placeholder={f.placeholder}
                  onChange={(e) => set(f.name, e.target.value)}
                  className="min-h-11 text-sm text-foreground"
                  autoFocus={f === fields[0]}
                />
              )}
            </label>
          );
        })}
      </div>
      <div className="flex gap-2">
        <Button type="submit" className="min-h-11" disabled={missing}>
          {submitLabel}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="min-h-11"
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

// ---------- a list you can add to, edit and remove from ----------

type Row = {
  title: ReactNode;
  meta?: ReactNode;
  badge?: ReactNode;
  trailing?: ReactNode;
};

function Collection<T>({
  noun,
  items,
  idOf,
  row,
  fields,
  valuesOf,
  blank,
  onAdd,
  onEdit,
  onRemove,
  locked,
  empty,
  max,
  root,
}: {
  noun: string;
  items: T[];
  idOf: (t: T) => string;
  row: (t: T) => Row;
  fields: Field[];
  valuesOf: (t: T) => Values;
  blank: Values;
  onAdd: (v: Values) => void;
  onEdit: (t: T, v: Values) => void;
  onRemove: (t: T) => void;
  /** Rows that can't be edited or removed, with the reason. */
  locked?: (t: T) => string | undefined;
  empty: string;
  /** Most items the contract allows. */
  max?: number;
  /** Draw the list as a tree under this parent (subagents). */
  root?: ReactNode;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  const shown = query
    ? items.filter((t) =>
        JSON.stringify(valuesOf(t)).toLowerCase().includes(query.toLowerCase()),
      )
    : items;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {items.length > 5 ? (
          <div className="relative flex-1">
            <label htmlFor={`find-${noun}`} className="sr-only">
              Find a {noun}
            </label>
            <SearchIcon
              className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
              aria-hidden
            />
            <Input
              id={`find-${noun}`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Find a ${noun}`}
              className="min-h-11 pl-9"
            />
          </div>
        ) : (
          <span className="flex-1 text-sm text-muted-foreground tabular-nums">
            {items.length} {items.length === 1 ? noun : `${noun}s`}
            {max ? ` of ${max}` : ""}
          </span>
        )}
        {adding ? null : (
          <Button
            className="min-h-11"
            disabled={max !== undefined && items.length >= max}
            onClick={() => {
              setAdding(true);
              setEditing(null);
            }}
          >
            <PlusIcon aria-hidden />
            New {noun}
          </Button>
        )}
      </div>
      {adding ? (
        <FieldForm
          fields={fields}
          initial={blank}
          submitLabel={`Add ${noun}`}
          onSubmit={(v) => {
            onAdd(v);
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      ) : null}
      {items.length === 0 && !adding ? (
        <div className="flex flex-col items-start gap-1 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          {empty}
        </div>
      ) : (
        <ul
          className={cn(
            "relative flex flex-col",
            root
              ? "gap-2"
              : "overflow-hidden rounded-xl border border-border bg-card",
          )}
        >
          {root ? (
            <>
              <li className="flex">{root}</li>
              {items.length ? (
                <li
                  aria-hidden
                  className="pointer-events-none absolute top-12 bottom-7 left-3 w-px bg-border"
                />
              ) : null}
            </>
          ) : null}
          {shown.map((t) => {
            const id = idOf(t);
            const r = row(t);
            const lockedWhy = locked?.(t);
            if (editing === id)
              return (
                <li
                  key={id}
                  className="border-b border-border p-2 last:border-b-0"
                >
                  <FieldForm
                    fields={fields}
                    initial={valuesOf(t)}
                    submitLabel="Save"
                    onSubmit={(v) => {
                      onEdit(t, v);
                      setEditing(null);
                    }}
                    onCancel={() => setEditing(null)}
                  />
                </li>
              );
            return (
              <li
                key={id}
                className={cn(
                  "group motion-colors relative flex min-h-14 items-center gap-3 px-3 py-2 hover:bg-muted/50",
                  root
                    ? "ml-8 rounded-xl border border-border bg-card"
                    : "border-b border-border last:border-b-0",
                )}
              >
                {root ? (
                  <span
                    aria-hidden
                    className="absolute top-1/2 -left-5 h-px w-5 bg-border"
                  />
                ) : null}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span className="truncate">{r.title}</span>
                    {r.badge}
                  </span>
                  {r.meta ? (
                    <span className="truncate text-xs text-muted-foreground">
                      {r.meta}
                    </span>
                  ) : null}
                </span>
                {r.trailing}
                {lockedWhy ? (
                  <span className="text-xs text-muted-foreground">
                    {lockedWhy}
                  </span>
                ) : (
                  <span className="flex opacity-100 @4xl:opacity-0 @4xl:group-hover:opacity-100 @4xl:group-focus-within:opacity-100 motion-colors">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label={`Edit ${noun}`}
                      onClick={() => {
                        setEditing(id);
                        setAdding(false);
                      }}
                    >
                      <PencilIcon aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11 text-destructive"
                      aria-label={`Remove ${noun}`}
                      onClick={() => onRemove(t)}
                    >
                      <Trash2Icon aria-hidden />
                    </Button>
                  </span>
                )}
              </li>
            );
          })}
          {shown.length === 0 && items.length ? (
            <li className="p-4 text-sm text-muted-foreground">
              No {noun} matches "{query}".
            </li>
          ) : null}
        </ul>
      )}
    </div>
  );
}

// ---------- small pieces ----------

function SectionHead({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end gap-2 border-b border-border pb-3">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h3 className="text-base font-medium">{title}</h3>
        {hint ? (
          <span className="text-sm text-muted-foreground">{hint}</span>
        ) : null}
      </span>
      {children}
    </header>
  );
}

function Choice({
  checked,
  disabled,
  onSelect,
  title,
  detail,
}: {
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  title: string;
  detail: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "motion-colors focus-ring flex min-h-14 flex-col items-start gap-1 rounded-xl border p-4 text-left disabled:cursor-not-allowed disabled:opacity-60",
        checked
          ? "border-primary ring-1 ring-primary"
          : "border-border hover:bg-muted",
      )}
    >
      <span className="font-medium">{title}</span>
      <span className="text-xs text-muted-foreground">{detail}</span>
    </button>
  );
}

function OnOff({
  on,
  label,
  onChange,
}: {
  on: boolean;
  label: string;
  onChange: (on: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="focus-ring flex min-h-11 items-center gap-2 rounded-full px-1 text-xs text-muted-foreground"
    >
      <span
        aria-hidden
        className={cn(
          "motion-colors flex h-5 w-9 items-center rounded-full p-0.5",
          on ? "justify-end bg-primary" : "justify-start bg-muted",
        )}
      >
        <span className="size-4 rounded-full bg-background shadow-sm" />
      </span>
      <span className="w-6">{on ? "On" : "Off"}</span>
    </button>
  );
}

// ---------- sections ----------

type Ctx = {
  agent: AgentSettings;
  save: ReturnType<typeof useAgentSave>;
  offer: (text: string, label: string) => void;
  goalId: string;
  runs: Run[];
};

function InstructionsSection({ agent, save }: Ctx) {
  const [text, setText] = useState(agent.instructions ?? "");
  useEffect(() => setText(agent.instructions ?? ""), [agent.instructions]);
  const rules =
    useWorkroom(
      (s) => s.room?.sections.find((x) => x.kind === "rules")?.items,
    ) ?? [];
  const dirty = text.trim() !== (agent.instructions ?? "").trim();
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Instructions"
        hint="Who it is and how it works. Read at the start of every run."
      />
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
          <FileTextIcon className="size-3.5" aria-hidden />
          instructions.md
          {dirty ? <Badge variant="outline">Unsaved</Badge> : null}
          <span className="ml-auto tabular-nums">{text.length} / 2000</span>
        </div>
        <Textarea
          aria-label="Instructions"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={12}
          maxLength={2000}
          className="rounded-none border-0 font-mono text-sm shadow-none focus-visible:ring-0"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          className="min-h-11"
          disabled={!dirty || !text.trim()}
          onClick={() =>
            save({ instructions: text.trim() }, "changed instructions")
          }
        >
          Save
        </Button>
        <Button
          variant="ghost"
          className="min-h-11"
          disabled={!dirty}
          onClick={() => setText(agent.instructions ?? "")}
        >
          Discard
        </Button>
        {instructionsChanged(agent) ? (
          <Button
            variant="ghost"
            className="ml-auto min-h-11"
            onClick={() =>
              save(
                { instructions: defaultAgent(agent.name).instructions },
                "reset instructions",
              )
            }
          >
            Reset to the starting text
          </Button>
        ) : null}
      </div>
      {rules.length ? (
        <div className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-muted-foreground">
            Also follows this Goal's rules
          </span>
          {rules.slice(0, 5).map((r) => (
            <span key={r.id}>{r.title}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

const ASK_HINT = "Spends, sends or submits";

/** Which models really ran this agent's steps, from its runs. */
function modelsUsed(runs: readonly Run[]): { model: string; steps: number }[] {
  const n: Record<string, number> = {};
  for (const r of runs)
    for (const st of r.steps ?? [])
      if (st.model) n[st.model] = (n[st.model] ?? 0) + 1;
  return Object.entries(n)
    .map(([model, steps]) => ({ model, steps }))
    .sort((a, b) => b.steps - a.steps);
}

const shortModel = (id: string) => id.split("/").at(-1) ?? id;

/** Model picker (after affectUI's Model Menu): every Fireworks model an agent
 * can run on, grouped by speed, with its maker's logo and credit use. */
function ModelMenu({
  value,
  onPick,
}: {
  value: string;
  onPick: (m: CatalogModel) => void;
}) {
  const tiers = ["fast", "balanced", "capable"] as const;
  return (
    <fieldset className="model-menu flex flex-col gap-1 rounded-2xl border border-border bg-card p-2">
      <legend className="sr-only">Model</legend>
      {tiers.map((tier) => (
        <div key={tier} className="flex flex-col">
          <span className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground">
            {TIER_LABEL[tier]}
          </span>
          {AGENT_MODELS.filter((m) => m.tier === tier).map((m) => {
            const on = m.id === value;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={on}
                onClick={() => onPick(m)}
                className="model-row focus-ring flex items-center gap-3 rounded-xl px-3 py-2 text-left"
              >
                {/* biome-ignore lint/performance/noImgElement: maker logo SVG */}
                <img
                  src={`/brand/models/${m.logo}.svg`}
                  alt=""
                  width={20}
                  height={20}
                  className="size-5 shrink-0"
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{m.name}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {m.maker} · {m.note}
                  </span>
                </span>
                <span
                  className="flex shrink-0 gap-0.5"
                  title={`Credit use ${costLevel(m.id)} of 4`}
                >
                  {[1, 2, 3, 4].map((n) => (
                    <span
                      key={n}
                      className={`size-1.5 rounded-full ${
                        n <= costLevel(m.id) ? "bg-highlight" : "bg-border"
                      }`}
                    />
                  ))}
                  <span className="sr-only">
                    Credit use {costLevel(m.id)} of 4
                  </span>
                </span>
                <CheckIcon
                  className={`size-4 shrink-0 ${on ? "opacity-100" : "opacity-0"}`}
                  aria-hidden
                />
              </button>
            );
          })}
        </div>
      ))}
    </fieldset>
  );
}

function ModelSection({ agent, save, runs }: Ctx) {
  const used = modelsUsed(runs);
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Model"
        hint="Pick the Fireworks model this agent thinks with. Bigger models are more thorough and use more credits."
      />
      <PoweredByFireworks />
      <ModelMenu
        value={
          agent.model ??
          DEFAULT_AGENT_MODEL[agent.speed === "thorough" ? "thorough" : "fast"]
        }
        onPick={(m) =>
          save(
            { model: m.id, speed: m.tier === "fast" ? "fast" : "thorough" },
            `runs on ${m.name}`,
          )
        }
      />
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
        <span className="text-sm font-medium">What really ran</span>
        {used.length ? (
          <ul className="flex flex-col gap-1.5">
            {used.map((u) => {
              const share = u.steps / used.reduce((n, x) => n + x.steps, 0);
              return (
                <li key={u.model} className="flex items-center gap-3 text-sm">
                  <CpuIcon
                    className="size-4 text-muted-foreground"
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate font-mono text-xs">
                    {shortModel(u.model)}
                  </span>
                  <span className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-primary"
                      style={{ width: `${Math.round(share * 100)}%` }}
                    />
                  </span>
                  <span className="w-16 text-right text-xs tabular-nums text-muted-foreground">
                    {u.steps} {u.steps === 1 ? "step" : "steps"}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <span className="text-sm text-muted-foreground">
            No steps yet. The models it uses show here after its first run.
          </span>
        )}
        <span className="text-xs text-muted-foreground">
          All on Fireworks. If a model is busy, a fallback answers so the run
          keeps going.
        </span>
      </div>
    </div>
  );
}

function PermissionsSection({
  agent,
  save,
  goalId,
  approved,
}: Ctx & { approved: number }) {
  const tools = agent.tools ?? [];
  const red = tools.filter((t) => askLocked(t));
  const counts = { alone: 0, asks: 0, never: 0 };
  for (const t of tools) counts[toolLevel(t)] += 1;
  const total = Math.max(1, tools.length);
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Permissions"
        hint="How much it does on its own, and where it always stops for you."
      />
      <AutonomyDial
        agent={agent}
        approved={approved}
        earnAfter={FREE_ACTIONS_AFTER}
      />
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
        <span className="flex items-center gap-2 text-sm font-medium">
          Its tools
          <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums">
            {counts.alone} on its own · asks first {counts.asks} · never{" "}
            {counts.never}
          </span>
        </span>
        <span
          aria-hidden
          className="flex h-2 overflow-hidden rounded-full bg-muted"
        >
          <span
            className="bg-chart-3"
            style={{ width: `${(counts.alone / total) * 100}%` }}
          />
          <span
            className="bg-highlight"
            style={{ width: `${(counts.asks / total) * 100}%` }}
          />
        </span>
        <Link
          href={`/goals/${goalId}/agents?agent=${encodeURIComponent(agent.key)}&s=tools`}
          scroll={false}
          className="focus-ring self-start text-sm text-primary underline-offset-4 hover:underline"
        >
          Change a tool's level in Tools
        </Link>
      </div>
      {red.length ? (
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-card p-3">
          <span className="flex items-center gap-2 text-sm font-medium">
            <LockIcon className="size-4 text-highlight" aria-hidden />
            Red lines
          </span>
          <span className="text-xs text-muted-foreground">
            These always ask you first, whatever the level above.
          </span>
          {red.map((t) => (
            <span
              key={t.id}
              className="flex min-h-9 items-center gap-2 border-b border-border text-sm last:border-b-0"
            >
              <span className="flex-1">{t.label}</span>
              <Badge variant="outline" className="text-highlight">
                Always asks
              </Badge>
            </span>
          ))}
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
        <Choice
          checked={agent.escalateTo !== "main_agent"}
          onSelect={() => save({ escalateTo: "you" }, "asks you when stuck")}
          title="When stuck, ask me"
          detail="Shows up in Review; other work goes on"
        />
        <Choice
          checked={agent.escalateTo === "main_agent"}
          onSelect={() =>
            save({ escalateTo: "main_agent" }, "asks the main agent when stuck")
          }
          title="Ask the main agent first"
          detail="It only reaches you if the main agent can't answer"
        />
      </div>
    </div>
  );
}

/** Three-way level for one tool (segmented control). */
function LevelControl({
  tool,
  onChange,
}: {
  tool: Tool;
  onChange: (l: ToolLevel) => void;
}) {
  const level = toolLevel(tool);
  const locked = askLocked(tool);
  return (
    // biome-ignore lint/a11y/useSemanticElements: a segmented control, not a form section
    <div
      role="group"
      aria-label={`${tool.label} level`}
      className="inline-flex rounded-lg bg-muted p-0.5"
    >
      {(["alone", "asks", "never"] as const).map((l) => {
        const off = l === "alone" && locked;
        return (
          <button
            key={l}
            type="button"
            aria-pressed={level === l}
            disabled={off}
            title={
              off ? "Spends, sends or submits, so it always asks" : undefined
            }
            onClick={() => onChange(l)}
            className={cn(
              "motion-colors focus-ring min-h-9 rounded-md px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-40",
              level === l
                ? "bg-background font-medium text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {LEVEL_LABEL[l]}
          </button>
        );
      })}
    </div>
  );
}

const LINE: Record<ToolLevel, string> = {
  alone: "bg-chart-3",
  asks: "bg-highlight",
  never: "bg-border",
};

/** A tool card on the access map. */
function ToolNode({
  tool,
  calls,
  side,
  selected,
  onSelect,
}: {
  tool: Tool;
  calls: number;
  side: "left" | "right";
  selected: boolean;
  onSelect: () => void;
}) {
  const level = toolLevel(tool);
  return (
    <div
      className={cn(
        "flex items-center",
        side === "left" ? "flex-row" : "flex-row-reverse",
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          "motion-ui focus-ring flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-left @3xl:w-52 @3xl:flex-none",
          level === "never" ? "border-dashed opacity-60" : "border-border",
          selected ? "ring-2 ring-primary" : "hover:bg-muted/60",
        )}
      >
        <span
          aria-hidden
          className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-medium"
        >
          {tool.label.slice(0, 1)}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm">{tool.label}</span>
          <span className="truncate text-xs text-muted-foreground">
            {level === "never"
              ? "No access"
              : calls
                ? `${calls} ${calls === 1 ? "call" : "calls"}`
                : "Not used yet"}
          </span>
        </span>
      </button>
      <span
        aria-hidden
        className={cn(
          "hidden h-0.5 min-w-6 flex-1 @3xl:block",
          level === "asks" ? "flow-h text-highlight" : LINE[level],
          level === "never" ? "opacity-60" : undefined,
        )}
      />
    </div>
  );
}

function ToolsSection({ agent, save, offer, runs }: Ctx) {
  const tools = agent.tools ?? [];
  const calls = toolCalls(runs);
  const [picked, setPicked] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const sel = tools.find((t) => t.id === picked);
  const half = Math.ceil(tools.length / 2);
  const fields: Field[] = [
    {
      name: "label",
      label: "What it does",
      kind: "text",
      placeholder: "Read a PDF",
      required: true,
    },
    {
      name: "asks",
      label: "Ask me before each use",
      kind: "check",
      forcedOn: (v) => askLocked({ id: "", label: String(v.label ?? "") }),
      hint: ASK_HINT,
    },
  ];
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Tools"
        hint="What it can reach. Pick a tool to set its level, rename or remove it."
      >
        <Button
          className="min-h-11"
          disabled={tools.length >= MAX.tools || adding}
          onClick={() => {
            setAdding(true);
            setPicked(null);
          }}
        >
          <PlusIcon aria-hidden />
          New tool
        </Button>
      </SectionHead>
      {adding ? (
        <FieldForm
          fields={fields}
          initial={{ label: "", asks: false }}
          submitLabel="Add tool"
          onSubmit={(v) => {
            const tool = newTool(String(v.label), v.asks === true);
            save(
              { tools: [...tools, tool] },
              `can ${tool.label.toLowerCase()}`,
            );
            setAdding(false);
            setPicked(tool.id);
          }}
          onCancel={() => setAdding(false)}
        />
      ) : null}
      {/* access map: the agent in the middle, tools on both sides */}
      <div className="grid grid-cols-1 items-center gap-3 rounded-xl border border-border bg-muted/20 p-4 @3xl:grid-cols-5 @3xl:gap-x-0">
        <div className="flex flex-col gap-2 @3xl:order-1 @3xl:col-span-2">
          {tools.slice(0, half).map((t) => (
            <ToolNode
              key={t.id}
              tool={t}
              calls={callsFor(calls, t)}
              side="left"
              selected={t.id === picked}
              onSelect={() => {
                setPicked(t.id === picked ? null : t.id);
                setEditing(false);
              }}
            />
          ))}
        </div>
        <div className="order-first flex flex-col items-center gap-2 @3xl:order-2">
          <span className="flex items-center gap-2 rounded-xl border border-primary bg-card px-4 py-3">
            <BotIcon className="size-5 text-primary" aria-hidden />
            <span className="text-sm font-medium">{agent.name}</span>
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">
            {tools.filter((t) => t.on).length} of {tools.length} tools on
          </span>
        </div>
        <div className="flex flex-col gap-2 @3xl:order-3 @3xl:col-span-2">
          {tools.slice(half).map((t) => (
            <ToolNode
              key={t.id}
              tool={t}
              calls={callsFor(calls, t)}
              side="right"
              selected={t.id === picked}
              onSelect={() => {
                setPicked(t.id === picked ? null : t.id);
                setEditing(false);
              }}
            />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-5 bg-chart-3" /> On its own
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="flow-h h-0.5 w-5 text-highlight" /> Asks
          first
        </span>
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="h-0.5 w-5 bg-border" /> No access
        </span>
      </div>
      {sel ? (
        editing ? (
          <FieldForm
            fields={fields}
            initial={{ label: sel.label, asks: sel.needsYes === true }}
            submitLabel="Save"
            onSubmit={(v) => {
              const label = String(v.label).trim();
              save(
                {
                  tools: updateById(tools, sel.id, {
                    label,
                    needsYes:
                      v.asks === true || askLocked({ id: sel.id, label }),
                  }),
                },
                `changed the tool "${label}"`,
              );
              setEditing(false);
            }}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-2 text-sm font-medium">
                {sel.label}
                {askLocked(sel) ? (
                  <Badge variant="outline" className="text-highlight">
                    <LockIcon aria-hidden />
                    Red line
                  </Badge>
                ) : null}
              </span>
              <span className="text-xs text-muted-foreground">
                {isBuiltInTool(sel) ? "Built in" : "Added by you"} ·{" "}
                {callsFor(calls, sel)} calls so far
              </span>
            </span>
            <LevelControl
              tool={sel}
              onChange={(l) =>
                save(
                  { tools: setToolLevel(tools, sel.id, l) },
                  `${sel.label}: ${LEVEL_LABEL[l].toLowerCase()}`,
                )
              }
            />
            {isBuiltInTool(sel) ? null : (
              <span className="flex">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label="Edit tool"
                  onClick={() => setEditing(true)}
                >
                  <PencilIcon aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11 text-destructive"
                  aria-label="Remove tool"
                  onClick={() => {
                    const label = `removed the tool "${sel.label}"`;
                    save({ tools: removeById(tools, sel.id) }, label);
                    offer(`Removed ${sel.label}`, label);
                    setPicked(null);
                  }}
                >
                  <Trash2Icon aria-hidden />
                </Button>
              </span>
            )}
          </div>
        )
      ) : null}
    </div>
  );
}

function SkillsSection({ agent, save, offer }: Ctx) {
  const skills = agent.skills ?? [];
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const use = (name: string) => SKILL_LIBRARY.find((l) => l.name === name)?.use;
  const q = query.trim().toLowerCase();
  const mine = skills.filter((s) => s.toLowerCase().includes(q));
  const discover = SKILL_LIBRARY.filter(
    (l) =>
      !skills.includes(l.name) && (l.name + l.use).toLowerCase().includes(q),
  );
  const full = skills.length >= MAX.skills;
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Skills"
        hint="Know-how it loads only when a step needs it."
      >
        <Button
          className="min-h-11"
          disabled={full || adding}
          onClick={() => setAdding(true)}
        >
          <PlusIcon aria-hidden />
          New skill
        </Button>
      </SectionHead>
      <div className="relative">
        <label htmlFor="find-skill" className="sr-only">
          Find a skill
        </label>
        <SearchIcon
          className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
          aria-hidden
        />
        <Input
          id="find-skill"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a skill"
          className="min-h-11 pl-9"
        />
      </div>
      {adding ? (
        <FieldForm
          fields={[
            {
              name: "name",
              label: "Skill",
              kind: "text",
              placeholder: "Read the rules",
              required: true,
            },
          ]}
          initial={{ name: "" }}
          submitLabel="Add skill"
          onSubmit={(v) => {
            save(
              { skills: addSkill(skills, String(v.name)) },
              `learned "${String(v.name).trim()}"`,
            );
            setAdding(false);
          }}
          onCancel={() => setAdding(false)}
        />
      ) : null}
      <div className="flex flex-col gap-2">
        <span className="label text-muted-foreground tabular-nums">
          Yours · {skills.length} of {MAX.skills}
        </span>
        {mine.length ? (
          <ul className="grid grid-cols-1 gap-2 @2xl:grid-cols-2 @5xl:grid-cols-3">
            {mine.map((sk) =>
              editing === sk ? (
                <li key={sk} className="@2xl:col-span-2 @5xl:col-span-3">
                  <FieldForm
                    fields={[
                      {
                        name: "name",
                        label: "Skill",
                        kind: "text",
                        required: true,
                      },
                    ]}
                    initial={{ name: sk }}
                    submitLabel="Save"
                    onSubmit={(v) => {
                      save(
                        { skills: renameSkill(skills, sk, String(v.name)) },
                        `renamed the skill "${sk}"`,
                      );
                      setEditing(null);
                    }}
                    onCancel={() => setEditing(null)}
                  />
                </li>
              ) : (
                <li
                  key={sk}
                  className="group flex min-h-20 items-start gap-2 rounded-xl border border-border bg-card p-3"
                >
                  <SparklesIcon
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm font-medium">{sk}</span>
                    <span className="line-clamp-2 text-xs text-muted-foreground">
                      {use(sk) ?? "Your own know-how"}
                    </span>
                  </span>
                  <span className="motion-colors flex @4xl:opacity-0 @4xl:group-hover:opacity-100 @4xl:group-focus-within:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11"
                      aria-label={`Rename ${sk}`}
                      onClick={() => setEditing(sk)}
                    >
                      <PencilIcon aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-11 text-destructive"
                      aria-label={`Remove ${sk}`}
                      onClick={() => {
                        const label = `dropped the skill "${sk}"`;
                        save({ skills: skills.filter((x) => x !== sk) }, label);
                        offer(`Removed ${sk}`, label);
                      }}
                    >
                      <Trash2Icon aria-hidden />
                    </Button>
                  </span>
                </li>
              ),
            )}
          </ul>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            {q
              ? `None of its skills match "${query}".`
              : "No skills yet. Add one below or write your own."}
          </p>
        )}
      </div>
      {discover.length ? (
        <div className="flex flex-col gap-2">
          <span className="label text-muted-foreground">
            Add from the library
          </span>
          <ul className="grid grid-cols-1 gap-2 @2xl:grid-cols-2 @5xl:grid-cols-3">
            {discover.map((l) => (
              <li
                key={l.name}
                className="flex min-h-20 items-start gap-2 rounded-xl border border-dashed border-border p-3"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm">{l.name}</span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">
                    {l.use}
                  </span>
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-11"
                  disabled={full}
                  aria-label={`Add ${l.name}`}
                  onClick={() =>
                    save(
                      { skills: addSkill(skills, l.name) },
                      `learned "${l.name}"`,
                    )
                  }
                >
                  <PlusIcon aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function ConnectionsSection({ agent, save, offer }: Ctx) {
  const list = agent.connections ?? [];
  const add = (label: string, actsAs: "you" | "agent" = "agent") =>
    save(
      { connections: [...list, { id: newId("con"), label, actsAs }] },
      `can use ${label}`,
    );
  const popular = APP_LIBRARY.filter(
    (a) => !list.some((c) => c.label.toLowerCase() === a.toLowerCase()),
  );
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Connections"
        hint="Your accounts it can use, and whether it acts as you or as itself."
      />
      <Collection
        noun="connection"
        items={list}
        idOf={(c) => c.id}
        max={MAX.connections}
        row={(c) => ({
          title: (
            <span className="inline-flex items-center gap-2">
              <AppLogo name={c.label} size="sm" />
              {c.label}
            </span>
          ),
          trailing: (
            // biome-ignore lint/a11y/useSemanticElements: a segmented control, not a form section
            <div
              role="group"
              aria-label={`${c.label} acts as`}
              className="inline-flex rounded-lg bg-muted p-0.5"
            >
              {(["agent", "you"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={c.actsAs === v}
                  onClick={() =>
                    save(
                      { connections: updateById(list, c.id, { actsAs: v }) },
                      `uses ${c.label} as ${v === "you" ? "you" : "itself"}`,
                    )
                  }
                  className={cn(
                    "motion-colors focus-ring min-h-9 rounded-md px-2.5 text-xs",
                    c.actsAs === v
                      ? "bg-background font-medium shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {v === "you" ? "As you" : "As the agent"}
                </button>
              ))}
            </div>
          ),
        })}
        fields={[
          {
            name: "label",
            label: "Account",
            kind: "text",
            placeholder: "GitHub",
            required: true,
          },
          {
            name: "actsAs",
            label: "Acts as",
            kind: "select",
            options: [
              { value: "agent", label: "Acts as the agent" },
              { value: "you", label: "Acts as you" },
            ],
          },
        ]}
        valuesOf={(c) => ({ label: c.label, actsAs: c.actsAs })}
        blank={{ label: "", actsAs: "agent" }}
        onAdd={(v) =>
          add(String(v.label).trim(), v.actsAs === "you" ? "you" : "agent")
        }
        onEdit={(c, v) =>
          save(
            {
              connections: updateById(list, c.id, {
                label: String(v.label).trim(),
                actsAs: v.actsAs === "you" ? "you" : "agent",
              }),
            },
            `changed the connection "${String(v.label).trim()}"`,
          )
        }
        onRemove={(c) => {
          const label = `stopped using ${c.label}`;
          save({ connections: removeById(list, c.id) }, label);
          offer(`Removed ${c.label}`, label);
        }}
        empty="No accounts linked. Pick one below."
      />
      {popular.length && list.length < MAX.connections ? (
        <div className="flex flex-col gap-2">
          <span className="label text-muted-foreground">Popular</span>
          <div className="flex flex-wrap gap-2">
            {popular.map((a) => (
              <Button
                key={a}
                variant="outline"
                className="min-h-11"
                onClick={() => add(a)}
              >
                <AppLogo name={a} size="sm" className="-ml-1 size-6" />
                {a}
              </Button>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">
            Signing in to the account itself happens in Connections.
          </span>
        </div>
      ) : null}
    </div>
  );
}

function SubagentsSection({ agent, save, offer, runs }: Ctx) {
  const list = agent.subagents ?? [];
  const helperRuns = runs.filter((r) => r.parentRunId).length;
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Subagents"
        hint="Small helpers it hands one job to, so its own work stays focused."
      />
      <Collection
        noun="subagent"
        items={list}
        idOf={(s) => s.id}
        max={MAX.subagents}
        root={
          <span className="flex items-center gap-2 rounded-xl border border-primary bg-card px-3 py-2 text-sm font-medium">
            <BotIcon className="size-4 text-primary" aria-hidden />
            {agent.name}
            {helperRuns ? (
              <span className="text-xs font-normal text-muted-foreground">
                · started {helperRuns} helper runs
              </span>
            ) : null}
          </span>
        }
        row={(s) => ({
          title: s.name,
          meta: s.brief ?? "No job written yet",
        })}
        fields={[
          {
            name: "name",
            label: "Name",
            kind: "text",
            placeholder: "Rules reader",
            required: true,
          },
          {
            name: "brief",
            label: "Its one job",
            kind: "textarea",
            placeholder: "Reads the rules page and lists every deadline",
          },
        ]}
        valuesOf={(s) => ({ name: s.name, brief: s.brief ?? "" })}
        blank={{ name: "", brief: "" }}
        onAdd={(v) =>
          save(
            {
              subagents: [
                ...list,
                {
                  id: newId("sub"),
                  name: String(v.name).trim(),
                  ...(String(v.brief).trim()
                    ? { brief: String(v.brief).trim() }
                    : {}),
                },
              ],
            },
            `added ${String(v.name).trim()}`,
          )
        }
        onEdit={(s, v) =>
          save(
            {
              subagents: updateById(list, s.id, {
                name: String(v.name).trim(),
                brief: String(v.brief).trim() || undefined,
              }),
            },
            `changed the subagent "${String(v.name).trim()}"`,
          )
        }
        onRemove={(s) => {
          const label = `removed the subagent "${s.name}"`;
          save({ subagents: removeById(list, s.id) }, label);
          offer(`Removed ${s.name}`, label);
        }}
        empty="No subagents. It does every step itself."
      />
    </div>
  );
}

const whenText = (d: Date, now = new Date()) => {
  const mins = Math.round((d.getTime() - now.getTime()) / 60000);
  const time = d.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
  const day =
    d.toDateString() === now.toDateString()
      ? "today"
      : d.toLocaleDateString(undefined, { weekday: "short" });
  const rel =
    mins < 60
      ? `in ${mins}m`
      : mins < 1440
        ? `in ${Math.round(mins / 60)}h`
        : "";
  return `${day} ${time}${rel ? ` · ${rel}` : ""}`;
};

function SchedulesSection({ agent, save, offer }: Ctx) {
  const list = agent.schedules ?? [];
  const dueOn = useWorkroom((s) => s.goal?.dueOn);
  const now = new Date();
  const next = upcoming(list, now, 5);
  const dayEnd = now.getTime() + 24 * 3600 * 1000;
  const today = next.filter((n) => n.at.getTime() <= dayEnd);
  const every = (Object.keys(EVERY_LABEL) as Schedule["every"][]).map((k) => ({
    value: k,
    label: k === "week" ? "Every week (Mondays)" : EVERY_LABEL[k],
  }));
  const toSchedule = (v: Values, keep?: Schedule): Omit<Schedule, "id"> => ({
    every: String(v.every) as Schedule["every"],
    at: String(v.at),
    task: String(v.task).trim(),
    ...(String(v.until) ? { until: String(v.until) } : {}),
    ...(keep?.paused ? { paused: true } : {}),
  });
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Schedules"
        hint="Runs it starts on its own. They begin once the scheduler is on for your Space."
      />
      {/* the line: the next 24 hours with each coming run as a marker */}
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
        <div className="relative h-8">
          <span
            aria-hidden
            className="absolute top-1/2 right-0 left-0 h-px bg-border"
          />
          <span
            aria-hidden
            className="absolute top-1/2 left-0 size-2.5 -translate-y-1/2 rounded-full bg-primary"
          />
          {today.map((n) => (
            <span
              key={`${n.schedule.id}-${n.at.getTime()}`}
              title={`${n.schedule.task} · ${whenText(n.at, now)}`}
              className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-primary bg-background"
              style={{
                left: `${((n.at.getTime() - now.getTime()) / (dayEnd - now.getTime())) * 100}%`,
              }}
            />
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Now</span>
          <span>+12h</span>
          <span>+24h</span>
        </div>
        <span className="text-sm">
          {next[0]
            ? `Next: ${next[0].schedule.task} · ${whenText(next[0].at, now)}`
            : list.length
              ? "Nothing coming up. Every schedule is paused or has ended."
              : "Nothing scheduled."}
        </span>
      </div>
      <Collection
        noun="schedule"
        items={list}
        idOf={(s) => s.id}
        max={MAX.schedules}
        row={(s) => {
          const at = nextRun(s, now);
          return {
            title: s.task,
            meta: `${s.every === "week" ? "Every Monday" : EVERY_LABEL[s.every]} at ${s.at}${
              s.until ? ` · until ${s.until}` : ""
            }${at ? ` · next ${whenText(at, now)}` : s.paused ? "" : " · ended"}`,
            badge: s.paused ? <Badge variant="outline">Paused</Badge> : null,
            trailing: (
              <OnOff
                on={!s.paused}
                label={`Run ${s.task}`}
                onChange={(on) =>
                  save(
                    {
                      schedules: list.map((x) =>
                        x.id === s.id ? { ...x, paused: !on } : x,
                      ),
                    },
                    `${on ? "resumed" : "paused"} "${s.task}"`,
                  )
                }
              />
            ),
          };
        }}
        fields={[
          {
            name: "task",
            label: "What it does",
            kind: "text",
            placeholder: "Check the rules page for changes",
            required: true,
          },
          { name: "every", label: "How often", kind: "select", options: every },
          { name: "at", label: "At", kind: "time", required: true },
          { name: "until", label: "Until", kind: "date" },
        ]}
        valuesOf={(s) => ({
          task: s.task,
          every: s.every,
          at: s.at,
          until: s.until ?? "",
        })}
        blank={{ task: "", every: "day", at: "08:00", until: dueOn ?? "" }}
        onAdd={(v) => {
          const s = toSchedule(v);
          save(
            { schedules: [...list, { id: newId("sch"), ...s }] },
            `runs ${EVERY_LABEL[s.every].toLowerCase()} at ${s.at}`,
          );
        }}
        onEdit={(s, v) =>
          save(
            {
              schedules: list.map((x) =>
                x.id === s.id ? { id: s.id, ...toSchedule(v, s) } : x,
              ),
            },
            `changed the schedule "${String(v.task).trim()}"`,
          )
        }
        onRemove={(s) => {
          const label = `removed the schedule "${s.task}"`;
          save({ schedules: removeById(list, s.id) }, label);
          offer(`Removed ${s.task}`, label);
        }}
        empty="No schedules. It runs only when handed a Task."
      />
      {next.length > 1 ? (
        <div className="flex flex-col gap-1">
          <span className="label text-muted-foreground">Next 5 runs</span>
          {next.map((n) => (
            <span
              key={`${n.schedule.id}-${n.at.getTime()}`}
              className="flex min-h-9 items-center gap-2 border-b border-border text-sm last:border-b-0"
            >
              <CalendarClockIcon
                className="size-4 text-muted-foreground"
                aria-hidden
              />
              <span className="flex-1 truncate">{n.schedule.task}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {whenText(n.at, now)}
              </span>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ChannelsSection({ agent, save }: Ctx) {
  const channels = agent.channels ?? ["workroom"];
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Channels"
        hint="Where you can talk to it. Same agent, same memory, everywhere."
      />
      <ul className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
        {ALL_CHANNELS.map((c) => {
          const on = channels.includes(c);
          const fixed = c === "workroom";
          return (
            <li
              key={c}
              className="flex min-h-14 items-center gap-3 border-b border-border px-3 last:border-b-0"
            >
              <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-md bg-muted text-xs font-medium"
              >
                {CHANNEL_LABEL[c].slice(0, 1)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">{CHANNEL_LABEL[c]}</span>
                <span className="text-xs text-muted-foreground">
                  {fixed
                    ? "Always on"
                    : on
                      ? "Messages reach this agent"
                      : "Needs the account linked in Connections"}
                </span>
              </span>
              {fixed ? (
                <Badge variant="secondary">Always on</Badge>
              ) : (
                <OnOff
                  on={on}
                  label={`Talk on ${CHANNEL_LABEL[c]}`}
                  onChange={(next) =>
                    save(
                      {
                        channels: next
                          ? [...channels, c]
                          : channels.filter((x) => x !== c),
                      },
                      `${next ? "started" : "stopped"} talking on ${CHANNEL_LABEL[c]}`,
                    )
                  }
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------- runs (Agent Inbox) ----------

type RunFilter = "all" | "running" | "waiting" | "failed" | "done";
const RUN_FILTERS: { key: RunFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "running", label: "Running" },
  { key: "waiting", label: "Needs you" },
  { key: "failed", label: "Failed" },
  { key: "done", label: "Done" },
];
const runMatches = (r: Run, f: RunFilter) =>
  f === "all"
    ? true
    : f === "failed"
      ? r.status === "failed" ||
        r.status === "interrupted" ||
        r.status === "stopped"
      : r.status === f;

const RUN_TONE: Record<Run["status"], string> = {
  running: "border-primary text-primary",
  waiting: "border-highlight text-highlight",
  done: "border-chart-3 text-chart-3",
  failed: "border-destructive text-destructive",
  stopped: "border-border text-muted-foreground",
  interrupted: "border-destructive text-destructive",
};

function RunsSection({
  agent,
  goalId,
  runs,
  subRuns,
  tone,
  model,
  runsHref,
}: Ctx & {
  subRuns: Run[];
  tone: number;
  model: string;
  runsHref: string;
}) {
  const [filter, setFilter] = useState<RunFilter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const shown = runs.filter((r) => runMatches(r, filter));
  const live = runs.find(
    (r) => r.status === "running" || r.status === "waiting",
  );
  return (
    <div className="flex flex-col gap-4">
      <SectionHead
        title="Runs"
        hint="Every run, newest first. Open one to see its steps."
      >
        <Button
          variant="outline"
          className="min-h-11"
          nativeButton={false}
          render={<Link href={runsHref as Route} />}
        >
          Open in Runs
        </Button>
      </SectionHead>
      {live ? (
        <AgentMonitor
          goalId={goalId}
          name={agent.name}
          model={model}
          run={live}
          tone={tone}
        />
      ) : null}
      <div role="tablist" className="flex flex-wrap gap-1.5">
        {RUN_FILTERS.map((f) => {
          const n = runs.filter((r) => runMatches(r, f.key)).length;
          if (f.key !== "all" && !n) return null;
          return (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "focus-ring min-h-9 rounded-full px-3 text-xs",
                filter === f.key
                  ? "bg-foreground text-background"
                  : "border border-border hover:bg-muted",
              )}
            >
              {f.label} <span className="tabular-nums">{n}</span>
            </button>
          );
        })}
      </div>
      {shown.length ? (
        <ul className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
          {shown.map((r) => {
            const isOpen = open === r.id;
            const steps = r.steps ?? [];
            return (
              <li key={r.id} className="border-b border-border last:border-b-0">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : r.id)}
                  className="motion-colors focus-ring flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left hover:bg-muted/50"
                >
                  <span
                    className={cn(
                      "shrink-0 rounded-full border px-2 py-0.5 text-xs",
                      RUN_TONE[r.status],
                    )}
                  >
                    {STATUS_LABEL[r.status]}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm">
                      {r.summary ?? steps.at(-1)?.action ?? "Run"}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {TRIGGER_LABEL[runTrigger(r)]} ·{" "}
                      {new Date(r.startedAt).toLocaleString(undefined, {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {formatMs(runDuration(r))} · {steps.length} steps
                    </span>
                  </span>
                  <ChevronDownIcon
                    className={cn(
                      "motion-ui size-4 text-muted-foreground",
                      isOpen ? "rotate-180" : undefined,
                    )}
                    aria-hidden
                  />
                </button>
                {isOpen ? (
                  <div className="flex flex-col gap-1 px-3 pb-3">
                    {steps.slice(-4).map((st, i) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: steps have no id
                        key={i}
                        className="flex min-h-9 items-center gap-2 rounded-lg bg-muted/40 px-2 text-sm"
                      >
                        {st.kind === "model" ? (
                          <CpuIcon
                            className="size-3.5 text-muted-foreground"
                            aria-hidden
                          />
                        ) : (
                          <WrenchIcon
                            className="size-3.5 text-muted-foreground"
                            aria-hidden
                          />
                        )}
                        <span className="min-w-0 flex-1 truncate">
                          {st.action}
                        </span>
                        {st.tool ? (
                          <span className="rounded border border-border px-1.5 font-mono text-xs text-muted-foreground">
                            {st.tool}
                          </span>
                        ) : null}
                        <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">
                          {formatMs(st.durationMs)}
                        </span>
                      </span>
                    ))}
                    <Link
                      href={`/goals/${goalId}/runs/${r.id}`}
                      className="focus-ring self-start py-2 text-sm text-primary underline-offset-4 hover:underline"
                    >
                      Open the full trace
                    </Link>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-1 rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
          {runs.length
            ? "No runs match this filter."
            : "No runs yet. Its first run starts when it's handed a Task."}
        </div>
      )}
      {subRuns.length ? (
        <div className="flex flex-col gap-2">
          <span className="label text-muted-foreground">
            Every step, by run
          </span>
          <ActivityLog runs={[...runs, ...subRuns]} />
        </div>
      ) : null}
    </div>
  );
}

// ---------- the page ----------

export type AgentWorkspaceProps = {
  goalId: string;
  agent: AgentSettings;
  status: CrewStatus;
  job: string;
  tone: number;
  lead?: boolean;
  runs: Run[];
  subRuns: Run[];
  approved: number;
  section: SectionKey;
};

export function AgentWorkspace({
  goalId,
  agent,
  status,
  job,
  tone,
  lead,
  runs,
  subRuns,
  approved,
  section,
}: AgentWorkspaceProps) {
  const router = useRouter();
  const save = useAgentSave(agent);
  const [undoOffer, setUndoOffer] = useState<Undoable>(null);
  const ctx: Ctx = {
    agent,
    goalId,
    runs,
    save: (patch, label) => {
      setUndoOffer(null);
      return save(patch, label);
    },
    offer: (text, label) => setUndoOffer({ text, label }),
  };
  const href = (s: SectionKey) =>
    `/goals/${goalId}/agents?agent=${encodeURIComponent(agent.key)}${s === "overview" ? "" : `&s=${s}`}`;
  const live = runs.find(
    (r) => r.status === "running" || r.status === "waiting",
  );
  const model = `${agentModel(agent)?.name ?? "Fast model"} · Fireworks`;
  const runsHref = `/goals/${goalId}/runs${runs[0]?.agentId ? `?agent=${encodeURIComponent(runs[0].agentId)}` : ""}`;
  const groups = [...new Set(SECTIONS.map((s) => s.group))];

  const body = (() => {
    switch (section) {
      case "instructions":
        return <InstructionsSection {...ctx} />;
      case "model":
        return <ModelSection {...ctx} />;
      case "permissions":
        return <PermissionsSection {...ctx} approved={approved} />;
      case "tools":
        return <ToolsSection {...ctx} />;
      case "skills":
        return <SkillsSection {...ctx} />;
      case "connections":
        return <ConnectionsSection {...ctx} />;
      case "subagents":
        return <SubagentsSection {...ctx} />;
      case "schedules":
        return <SchedulesSection {...ctx} />;
      case "channels":
        return <ChannelsSection {...ctx} />;
      case "memory":
        return (
          <div className="flex flex-col gap-4">
            <SectionHead
              title="Memory"
              hint="What it keeps between runs. Edit, pause or forget anything."
            />
            <MemoryPanel agent={agent} />
          </div>
        );
      case "runs":
        return (
          <RunsSection
            {...ctx}
            subRuns={subRuns}
            tone={tone}
            model={model}
            runsHref={runsHref}
          />
        );
      default:
        return (
          <Overview
            ctx={ctx}
            model={model}
            run={live ?? runs[0]}
            tone={tone}
            href={href}
          />
        );
    }
  })();

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Back to all agents"
          onClick={() => router.push(`/goals/${goalId}/agents`)}
        >
          <ArrowLeftIcon aria-hidden />
        </Button>
        <AgentMark tone={tone} lead={lead} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-2">
            <h2 className="truncate text-lg font-medium">{agent.name}</h2>
            <StatusChip status={status} />
          </span>
          <span className="truncate text-sm text-muted-foreground">{job}</span>
        </span>
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => openRight("chat")}
        >
          <MessagesSquareIcon aria-hidden />
          Talk to it
        </Button>
      </header>

      <div className="grid grid-cols-1 gap-4 @4xl:grid-cols-4">
        <nav
          aria-label={`${agent.name} sections`}
          className="flex gap-1 overflow-x-auto @4xl:sticky @4xl:top-20 @4xl:flex-col @4xl:self-start @4xl:overflow-visible"
        >
          {groups.map((g) => (
            <div key={g} className="flex gap-1 @4xl:flex-col @4xl:pb-2">
              <span className="label hidden px-3 pt-1 text-muted-foreground @4xl:block">
                {g}
              </span>
              {SECTIONS.filter((s) => s.group === g).map((s) => {
                const Icon = ICON[s.key];
                const n = sectionCount(agent, s.key, runs.length);
                const on = s.key === section;
                return (
                  <Link
                    key={s.key}
                    href={href(s.key) as Route}
                    scroll={false}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "motion-colors focus-ring flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3 text-sm",
                      on
                        ? "bg-muted font-medium text-foreground"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    <span className="flex-1 whitespace-nowrap">{s.label}</span>
                    {n !== undefined ? (
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {n}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <section
          aria-label={SECTIONS.find((s) => s.key === section)?.label}
          className="flex min-w-0 flex-col gap-3 @4xl:col-span-3"
        >
          <UndoBar offer={undoOffer} onClose={() => setUndoOffer(null)} />
          {body}
        </section>
      </div>
    </div>
  );
}

/** One number with its label (Stat Card style). */
function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-card p-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-mono text-xl tabular-nums">{value}</span>
      {hint ? (
        <span className="text-xs text-muted-foreground">{hint}</span>
      ) : null}
    </div>
  );
}

function Overview({
  ctx,
  model,
  run,
  tone,
  href,
}: {
  ctx: Ctx;
  model: string;
  run?: Run;
  tone: number;
  href: (s: SectionKey) => string;
}) {
  const { agent, runs, goalId } = ctx;
  const finished = runs.filter(
    (r) => r.status !== "running" && r.status !== "waiting",
  );
  const good = finished.filter((r) => r.status === "done").length;
  const times = finished
    .map((r) => runDuration(r))
    .filter((n): n is number => n !== undefined);
  const avg = times.length
    ? times.reduce((a, b) => a + b, 0) / times.length
    : undefined;
  const tokens = runs.reduce((n, r) => {
    const t = tokenTotals(r);
    return n + (t ? t.input + t.output : 0);
  }, 0);
  const tiles = SECTIONS.filter(
    (s) =>
      sectionCount(agent, s.key, runs.length) !== undefined && s.key !== "runs",
  );
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 @3xl:grid-cols-4">
        <Stat label="Runs" value={String(runs.length)} />
        <Stat
          label="Finished well"
          value={
            finished.length
              ? `${Math.round((good / finished.length) * 100)}%`
              : "-"
          }
          hint={
            finished.length
              ? `${good} of ${finished.length}`
              : "No finished runs"
          }
        />
        <Stat
          label="Typical run"
          value={avg !== undefined ? formatMs(avg) : "-"}
        />
        <Stat label="Tokens" value={tokens ? formatTokens(tokens) : "-"} />
      </div>
      <AgentMonitor
        goalId={goalId}
        name={agent.name}
        model={model}
        run={run}
        tone={tone}
      />
      <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-2">
        <Link
          href={href("instructions") as Route}
          scroll={false}
          className="motion-colors focus-ring flex flex-col gap-2 rounded-xl border border-border bg-card p-3 hover:bg-muted/50"
        >
          <span className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
            <FileTextIcon className="size-3.5" aria-hidden />
            instructions.md
            <PencilIcon className="ml-auto size-3.5" aria-hidden />
          </span>
          <span className="line-clamp-4 font-mono text-sm whitespace-pre-line">
            {agent.instructions}
          </span>
        </Link>
        <ul className="grid grid-cols-2 gap-2">
          {tiles.map((s) => {
            const Icon = ICON[s.key];
            return (
              <li key={s.key}>
                <Link
                  href={href(s.key) as Route}
                  scroll={false}
                  className="motion-colors focus-ring flex min-h-14 items-center gap-2 rounded-xl border border-border bg-card px-3 hover:bg-muted/50"
                >
                  <Icon className="size-4 text-muted-foreground" aria-hidden />
                  <span className="flex-1 text-sm">{s.label}</span>
                  <span className="font-mono text-sm tabular-nums">
                    {sectionCount(agent, s.key, runs.length)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
