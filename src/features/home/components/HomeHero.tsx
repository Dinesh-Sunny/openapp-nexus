"use client";

// Board 1.0 front door hero: headline, subline, single input in the 1.1 Filled
// state, and a Start free handoff that carries the text to the home thread.
import { ImageIcon, LinkIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const HELPER_TEXT = "No account needed · your plan in about a minute";

export function HomeHero() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = value.trim();
    if (!query) {
      inputRef.current?.focus();
      return;
    }
    // Same-origin handoff (not a URL param): the hero's prompt must not be
    // auto-submittable from a link someone else crafted.
    sessionStorage.setItem("openapp:home-handoff", query);
    router.push("/studio");
  };

  return (
    <section
      aria-label="Start"
      className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-4 py-12 sm:px-6 sm:py-20"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
          More people finding you.{" "}
          <span className="sm:block">Your plan in a minute.</span>
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Drop in whatever you're promoting. We find what worked for others like
          you, and connect every task to the people, tools and businesses that
          get it done. You just approve.
        </p>
      </div>

      <form
        id="start"
        onSubmit={submit}
        className="flex w-full scroll-mt-8 flex-col gap-3"
      >
        <label
          htmlFor="promoting"
          className="text-sm font-medium text-foreground"
        >
          What are you promoting?
        </label>
        <div className="flex flex-col gap-2 rounded-2xl border-2 border-input bg-card p-2 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <Input
            ref={inputRef}
            id="promoting"
            name="q"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="What are you promoting?"
            autoComplete="off"
            enterKeyHint="send"
            className="h-11 border-0 bg-transparent px-2 text-base focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              aria-hidden="true"
              className="flex items-center gap-1.5 pl-1 text-xs text-muted-foreground"
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                <LinkIcon className="size-3.5" />
                Link
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                <ImageIcon className="size-3.5" />
                Photo
              </span>
            </div>
            <Button
              type="submit"
              className="min-h-11 rounded-full px-5 text-sm"
            >
              Start free
            </Button>
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground sm:text-sm">
          {HELPER_TEXT}
        </p>
      </form>
    </section>
  );
}
