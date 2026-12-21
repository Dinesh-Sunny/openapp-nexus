"use client";

// Add a rule in one row: what, the value, Must or Prefer, and where it applies.
import { PlusIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { type FitRule, type FitRuleKind, RULE_KIND } from "../lib/rules.ts";

type Difficulty = Schema<"DifficultyLevel">;

export function AddRule({
  categories,
  onAdd,
}: {
  categories: string[];
  onAdd: (rule: FitRule) => void;
}) {
  const [kind, setKind] = useState<FitRuleKind>("skip_topic");
  const [text, setText] = useState("");
  const [amount, setAmount] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("intermediate");
  const [strength, setStrength] = useState<"must" | "prefer">("must");
  const [category, setCategory] = useState("");
  const [error, setError] = useState<string | null>(null);
  const needs = RULE_KIND[kind].needs;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (needs === "text" && !text.trim())
      return setError("Add a word or place first.");
    const pounds = Number(amount);
    if (needs === "amount" && !(pounds > 0))
      return setError("Add an amount in pounds.");
    onAdd({
      id: `rul_${Date.now().toString(36)}`,
      kind,
      strength,
      source: "you",
      status: "on",
      createdAt: new Date().toISOString(),
      ...(needs === "text" ? { text: text.trim() } : {}),
      ...(needs === "amount"
        ? { amount: { amount: Math.round(pounds * 100), currency: "GBP" } }
        : {}),
      ...(needs === "difficulty" ? { difficulty } : {}),
      ...(category ? { category } : {}),
    });
    setText("");
    setAmount("");
    setError(null);
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          aria-label="Rule"
          value={kind}
          onChange={(e) => setKind(e.target.value as FitRuleKind)}
        >
          {(Object.keys(RULE_KIND) as FitRuleKind[]).map((k) => (
            <NativeSelectOption key={k} value={k}>
              {RULE_KIND[k].label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        {needs === "text" ? (
          <Input
            aria-label="Value"
            className="min-w-40 flex-1"
            placeholder={
              kind === "near_me"
                ? "London"
                : kind === "skip_topic"
                  ? "crypto"
                  : "Only events with free food"
            }
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError(null);
            }}
          />
        ) : null}
        {needs === "amount" ? (
          <Input
            aria-label="Amount in pounds"
            className="w-32"
            type="number"
            inputMode="decimal"
            min={1}
            placeholder="£ 1000"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError(null);
            }}
          />
        ) : null}
        {needs === "difficulty" ? (
          <NativeSelect
            aria-label="Difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
          >
            <NativeSelectOption value="beginner">Beginner</NativeSelectOption>
            <NativeSelectOption value="intermediate">
              Intermediate
            </NativeSelectOption>
            <NativeSelectOption value="advanced">Advanced</NativeSelectOption>
          </NativeSelect>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <fieldset className="inline-flex rounded-full bg-background p-0.5">
          <legend className="sr-only">Strength</legend>
          {(["must", "prefer"] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={strength === s}
              onClick={() => setStrength(s)}
              className={cn(
                "motion-colors rounded-full px-3 py-1 text-ui focus-ring",
                strength === s
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              {s === "must" ? "Must" : "Prefer"}
            </button>
          ))}
        </fieldset>
        <NativeSelect
          aria-label="Where it applies"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <NativeSelectOption value="">Everywhere</NativeSelectOption>
          {categories.map((c) => (
            <NativeSelectOption key={c} value={c}>
              Only in {c}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button type="submit" size="sm" className="ml-auto rounded-full">
          <PlusIcon aria-hidden />
          Add rule
        </Button>
      </div>
      <p aria-live="polite" className="text-xs text-destructive">
        {error ?? ""}
      </p>
    </form>
  );
}
