"use client";

// The first thing on Your fit: say who you are and what you want in your own
// words. We read it into facts and rules, say back what changed, and offer
// Undo. Nothing is guessed: unclear words are left alone.
import { ArrowUpIcon, SparklesIcon, Undo2Icon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { client } from "@/lib/api/client";
import { mergeRead } from "../lib/merge.ts";
import type { FitProfile } from "../lib/rules.ts";
import { saveFitProfile } from "../lib/use-fit-profile.ts";

const EXAMPLES = [
  "I'm a solo developer in London, no company yet",
  "Online only, skip crypto",
  "Prizes over £1k, budget under £50",
  "I'm a student, 21, team of 3",
];

type Result =
  { changes: string[]; before: FitProfile } | { error: string } | null;

export function TalkBox({
  profile,
  autoFocus,
  compact,
  placeholder = "Tell us about you, and what you want or never want to see",
}: {
  profile: FitProfile;
  autoFocus?: boolean;
  /** One line, no examples: for Explore and other screens. */
  compact?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result>(null);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const words = text.trim();
    if (!words)
      return setResult({ error: "Write a few words about you first." });
    setBusy(true);
    setResult(null);
    const { data, error } = await client.POST("/fit-profile/read", {
      body: { text: words },
    });
    setBusy(false);
    if (error || !data)
      return setResult({
        error: "We could not read that just now. Try again.",
      });
    const merged = mergeRead(profile, data, words);
    if (merged.changes.length === 0) {
      return setResult({
        error:
          "We did not catch anything to save. Try naming where you are, your team, or what to skip.",
      });
    }
    const saved = await saveFitProfile(merged.profile);
    if (!saved)
      return setResult({ error: "We could not save that. Try again." });
    setResult({ changes: merged.changes, before: profile });
    setText("");
  };

  return (
    <section
      aria-label="Tell us about you"
      className={compact ? "flex flex-col gap-1.5" : "flex flex-col gap-3"}
    >
      <form
        onSubmit={submit}
        className="motion-colors flex items-end gap-2 rounded-3xl border border-border bg-card p-2 pl-4 focus-within:border-primary"
      >
        <SparklesIcon
          className="mb-3 size-4 shrink-0 text-primary"
          aria-hidden
        />
        <label
          htmlFor={compact ? "fit-talk-compact" : "fit-talk"}
          className="sr-only"
        >
          Tell us about you in your own words
        </label>
        <Textarea
          id={compact ? "fit-talk-compact" : "fit-talk"}
          autoFocus={autoFocus}
          rows={1}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (result && "error" in result) setResult(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder={placeholder}
          className="min-h-10 flex-1 resize-none border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          maxLength={1000}
        />
        <Button
          type="submit"
          size="icon"
          className="shrink-0 rounded-full"
          disabled={busy}
          aria-label="Save what I wrote"
        >
          <ArrowUpIcon aria-hidden />
        </Button>
      </form>
      <div aria-live="polite" aria-atomic="true">
        {busy ? (
          <p className="text-xs text-muted-foreground">Reading…</p>
        ) : null}
        {result && "error" in result ? (
          <p className="text-xs text-destructive">{result.error}</p>
        ) : null}
        {result && "changes" in result ? (
          <div className="motion-enter flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-muted-foreground">Got it:</span>
            {result.changes.map((change) => (
              <span
                key={change}
                className="rounded-full bg-primary/10 px-2 py-0.5 text-primary"
              >
                {change}
              </span>
            ))}
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-xs"
              onClick={() => {
                void saveFitProfile(result.before);
                setResult(null);
              }}
            >
              <Undo2Icon aria-hidden />
              Undo
            </Button>
          </div>
        ) : null}
      </div>
      {!compact && !result && !busy && !text ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Examples">
          {EXAMPLES.map((example) => (
            <li key={example}>
              <button
                type="button"
                onClick={() => setText(example)}
                className="motion-colors rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground focus-ring"
              >
                {example}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
