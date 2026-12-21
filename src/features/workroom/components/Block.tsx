"use client";

// One Workroom section, drawn by its block kind with the shared Card, Badge,
// Progress and Button. The same renderer draws whatever the main agent writes.
import { SourceLink } from "@/components/page/SourceLink";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { Item, Section } from "../lib/kit.ts";
import { useWorkroom } from "./WorkroomProvider.tsx";

const STATUS = {
  done: { label: "Done", variant: "outline" },
  working: { label: "Working", variant: "secondary" },
  waiting: { label: "Waiting for you", variant: "default" },
  stuck: { label: "Stuck", variant: "destructive" },
  todo: { label: "Not started", variant: "outline" },
  spent: { label: "Spent", variant: "outline" },
  planned: { label: "Planned", variant: "outline" },
  needs_yes: { label: "Needs your yes", variant: "default" },
} as const;
const LABEL = {
  reported: "Reported",
  modelled: "Scout's estimate",
  placeholder: "To confirm",
} as const;

function StatusBadge({ item }: { item: Item }) {
  if (!item.status) return null;
  const s = STATUS[item.status];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

function Row({
  item,
  n,
  sectionId,
  children,
}: {
  item: Item;
  n: number;
  sectionId: string;
  children?: React.ReactNode;
}) {
  const select = useWorkroom((s) => s.select);
  const selected = useWorkroom(
    (s) =>
      s.selected?.sectionId === sectionId && s.selected?.itemId === item.id,
  );
  return (
    <li
      className={`flex flex-col gap-1 border-t border-border py-3 first:border-t-0 ${selected ? "bg-muted/50" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => select({ sectionId, itemId: item.id })}
          aria-pressed={selected}
          className="motion-colors focus-ring flex min-h-11 items-center gap-2 rounded-lg text-left font-medium hover:text-primary"
        >
          <span className="text-sm tabular-nums text-muted-foreground">
            {n}.
          </span>
          {item.title}
        </button>
        {item.owner ? (
          <span className="text-sm text-muted-foreground">{item.owner}</span>
        ) : null}
        <span className="ml-auto flex items-center gap-2">
          {item.value ? (
            <span className="text-sm tabular-nums text-muted-foreground">
              {item.value}
            </span>
          ) : null}
          {item.label ? (
            <Badge variant="outline">{LABEL[item.label]}</Badge>
          ) : null}
          <StatusBadge item={item} />
        </span>
      </div>
      {item.detail ? (
        <p className="text-sm text-muted-foreground">{item.detail}</p>
      ) : null}
      {item.next ? (
        <p className="text-sm text-muted-foreground">Next up: {item.next}</p>
      ) : null}
      {item.because ? (
        <p className="text-sm">
          <span className="font-medium">Because</span> {item.because}
        </p>
      ) : null}
      {item.source ? (
        item.source.startsWith("http") ? (
          <SourceLink url={item.source} className="-ml-2 self-start" />
        ) : (
          <span className="text-xs text-muted-foreground">
            Source: {item.source}
          </span>
        )
      ) : null}
      {children}
    </li>
  );
}

function Decisions({
  section,
  onAction,
}: {
  section: Section;
  onAction: (item: Item) => void;
}) {
  return (
    <ol className="flex flex-col gap-3">
      {section.items.map((item, i) => (
        <li key={item.id}>
          <Card className={i === 0 ? "ring-2 ring-primary" : undefined}>
            <CardHeader>
              <p className="label text-muted-foreground">
                {i === 0 ? "1 · Recommended" : `${i + 1}`}
              </p>
              <CardTitle className="text-lg">{item.title}</CardTitle>
              {item.because ? (
                <CardDescription>
                  <span className="font-medium text-foreground">Because</span>{" "}
                  {item.because}
                </CardDescription>
              ) : null}
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {item.detail ? (
                <p className="text-sm text-muted-foreground">{item.detail}</p>
              ) : null}
              <p className="text-xs text-muted-foreground">
                {item.id.startsWith("approval_")
                  ? "From the Planner's real plan"
                  : item.source
                    ? `Source: ${item.source}`
                    : "Suggested by the main agent from your setup, not from a run"}
              </p>
              {item.action ? (
                <Button
                  variant={i === 0 ? "default" : "outline"}
                  className="min-h-11 self-start rounded-full px-4"
                  onClick={() => onAction(item)}
                >
                  {item.action.replace(/\s+below$/i, "")}
                </Button>
              ) : null}
            </CardContent>
          </Card>
        </li>
      ))}
    </ol>
  );
}

function ProgressBlock({ section }: { section: Section }) {
  const done = section.items.filter((i) => i.status === "done").length;
  const pct = section.items.length
    ? Math.round((done / section.items.length) * 100)
    : 0;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">
        <span className="font-medium">
          {done} of {section.items.length} done
        </span>
      </p>
      <Progress value={pct} aria-label={section.title} />
      <ul className="flex flex-col">
        {section.items.map((item, i) => (
          <Row key={item.id} item={item} n={i + 1} sectionId={section.id} />
        ))}
      </ul>
    </div>
  );
}

export function Block({
  section,
  onAction,
}: {
  section: Section;
  onAction: (item: Item) => void;
}) {
  const body =
    section.kind === "decisions" ? (
      <Decisions section={section} onAction={onAction} />
    ) : section.kind === "progress" ? (
      <ProgressBlock section={section} />
    ) : section.items.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        Nothing here yet. Ask the agent to add something.
      </p>
    ) : (
      <ul className="flex flex-col">
        {section.items.map((item, i) => (
          <Row key={item.id} item={item} n={i + 1} sectionId={section.id}>
            {section.kind === "playbooks" && i === 0 ? (
              <Badge variant="secondary" className="self-start">
                Recommended
              </Badge>
            ) : null}
          </Row>
        ))}
      </ul>
    );
  if (section.kind === "decisions")
    return (
      <section
        aria-labelledby={`sec-${section.id}`}
        className="flex flex-col gap-3"
      >
        <div className="flex flex-col gap-1">
          <h2
            id={`sec-${section.id}`}
            className="text-2xl font-semibold tracking-tight"
          >
            {section.title === "Next for you"
              ? "Next for you"
              : `${section.items.length} ${section.items.length === 1 ? "thing needs" : "things need"} you today`}
          </h2>
          {section.note ? (
            <p className="text-sm text-muted-foreground">{section.note}</p>
          ) : null}
        </div>
        {body}
      </section>
    );
  return (
    <Card>
      <CardHeader>
        <CardTitle id={`sec-${section.id}`}>{section.title}</CardTitle>
        {section.note ? (
          <CardDescription>{section.note}</CardDescription>
        ) : null}
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
