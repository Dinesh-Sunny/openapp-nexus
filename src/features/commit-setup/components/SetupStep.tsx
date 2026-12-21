"use client";

// One setup question: a big title, then tiles to pick from, Your fit facts to
// confirm, or tools to connect now or later. The recommended tile comes first.
import { ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import type { Answer } from "../lib/build.ts";

type Question = Schema<"SetupQuestion">;

export function StepHeading({ title, help }: { title: string; help?: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-3xl font-semibold tracking-tight text-balance">
        {title}
      </h1>
      {help ? <p className="text-base text-muted-foreground">{help}</p> : null}
    </div>
  );
}

function Tiles({
  question,
  picked,
  onChange,
}: {
  question: Question;
  picked: string[];
  onChange: (optionIds: string[]) => void;
}) {
  const multi = question.kind === "multi";
  const max = question.maxPicks ?? question.options.length;
  const full = multi && picked.length >= max;
  const wide = question.options.some((o) => o.label.length > 32);
  const toggle = (id: string) => {
    if (!multi) return onChange([id]);
    onChange(
      picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id],
    );
  };
  // Same card pattern as Add a Space: native radios or checkboxes, ring when checked.
  return (
    <fieldset className="border-0 p-0">
      <legend
        className={multi ? "mb-3 text-sm text-muted-foreground" : "sr-only"}
      >
        {multi ? `Pick up to ${max} · ${picked.length} picked` : question.title}
      </legend>
      <div className={wide ? "grid gap-3" : "grid gap-3 @lg:grid-cols-2"}>
        {question.options.map((option) => {
          const on = picked.includes(option.id);
          return (
            <label
              key={option.id}
              className="motion-colors flex min-h-20 cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-4 has-checked:border-primary has-checked:ring-2 has-checked:ring-primary has-disabled:cursor-not-allowed has-disabled:opacity-60"
            >
              <input
                type={multi ? "checkbox" : "radio"}
                name={`setup-${question.id}`}
                value={option.id}
                checked={on}
                disabled={full && !on}
                onChange={() => toggle(option.id)}
                className="mt-1 size-4 accent-primary"
              />
              <span className="flex flex-1 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2 text-base font-medium">
                  {option.label}
                  {option.recommended ? (
                    <Badge variant="secondary">Recommended</Badge>
                  ) : null}
                  {option.fromChat ? (
                    <Badge variant="outline">From chat</Badge>
                  ) : null}
                </span>
                {option.hint ? (
                  <span className="text-sm text-muted-foreground">
                    {option.hint}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** number, text and date: one labelled box, with the suggested value as a chip. */
function Field({
  question,
  value,
  onChange,
}: {
  question: Question;
  value: string;
  onChange: (v: string) => void;
}) {
  const id = `setup-${question.id}`;
  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={id} className="sr-only">
        {question.title}
      </label>
      {question.kind === "text" ? (
        <Textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={question.placeholder}
          maxLength={200}
          rows={3}
        />
      ) : (
        <div className="flex items-center gap-3">
          <Input
            id={id}
            type={question.kind === "date" ? "date" : "number"}
            inputMode={question.kind === "number" ? "numeric" : undefined}
            min={question.kind === "number" ? question.min : undefined}
            max={
              question.kind === "number"
                ? question.max
                : question.kind === "date"
                  ? question.suggested
                  : undefined
            }
            step={question.step}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={question.placeholder}
            className="h-12 max-w-48 text-lg"
          />
          {question.unit ? (
            <span className="text-muted-foreground">{question.unit}</span>
          ) : null}
        </div>
      )}
      {question.suggested &&
      value !== question.suggested &&
      question.kind !== "date" ? (
        <button
          type="button"
          onClick={() => onChange(question.suggested ?? "")}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "min-h-11 self-start rounded-full px-4",
          )}
        >
          Use recommended: {question.suggested} {question.unit ?? ""}
        </button>
      ) : null}
      {question.kind === "number" &&
      question.min !== undefined &&
      question.max !== undefined ? (
        <p className="text-sm text-muted-foreground">
          Between {question.min} and {question.max}
          {question.unit ? ` ${question.unit}` : ""}.
        </p>
      ) : null}
    </div>
  );
}

function Facts({
  question,
  reasons,
}: {
  question: Question;
  reasons: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <dl className="divide-y divide-border border-y border-border">
        {(question.facts ?? []).map((fact) => (
          <div key={fact.key} className="flex min-h-14 items-center gap-4">
            <dt className="w-36 text-sm text-muted-foreground">{fact.label}</dt>
            <dd className="flex-1 font-medium">{fact.value}</dd>
          </div>
        ))}
      </dl>
      <Card size="sm">
        <CardHeader>
          <CardTitle>Do you qualify?</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {reasons}
          <Link
            href="/fit"
            className="motion-colors focus-ring self-start text-sm text-muted-foreground hover:text-foreground"
          >
            Change in Profile
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

function Connect({ question }: { question: Question }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {question.options.map((tool) => (
        <li key={tool.id} className="flex min-h-18 items-center gap-4 py-3">
          <span
            aria-hidden
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted font-semibold"
          >
            {tool.label[0]}
          </span>
          <span className="flex flex-1 flex-col">
            <span className="font-medium">{tool.label}</span>
            {tool.hint ? (
              <span className="text-sm text-muted-foreground">{tool.hint}</span>
            ) : null}
          </span>
          <a
            href="/connections"
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "min-h-11 rounded-full px-4",
            )}
          >
            Connect
            <ExternalLinkIcon className="size-3" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function SetupStep({
  question,
  answer,
  reasons,
  onAnswer,
  compact = false,
}: {
  question: Question;
  answer?: Answer;
  reasons: ReactNode;
  onAnswer: (answer: Answer) => void;
  /** Inside a row on the one-screen setup: no big heading. */
  compact?: boolean;
}) {
  const { kind } = question;
  return (
    <div
      className={cn("motion-fade flex flex-col", compact ? "gap-4" : "gap-6")}
      key={question.id}
    >
      {compact ? (
        question.help ? (
          <p className="text-sm text-muted-foreground">{question.help}</p>
        ) : null
      ) : (
        <StepHeading title={question.title} help={question.help} />
      )}
      {kind === "single" || kind === "multi" ? (
        <Tiles
          question={question}
          picked={answer?.optionIds ?? []}
          onChange={(optionIds) => onAnswer({ optionIds })}
        />
      ) : null}
      {kind === "number" || kind === "text" || kind === "date" ? (
        <Field
          question={question}
          value={answer?.value ?? ""}
          onChange={(value) => onAnswer({ value })}
        />
      ) : null}
      {kind === "facts" ? (
        <Facts question={question} reasons={reasons} />
      ) : null}
      {kind === "connect" ? <Connect question={question} /> : null}
    </div>
  );
}
