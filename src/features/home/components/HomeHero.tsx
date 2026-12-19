"use client";

// Board 1.0 front door hero: headline, subline, the shared composer in its
// hero variant, and a Start free handoff that carries the text to Studio.
import { useRouter } from "next/navigation";
import { SharedComposer } from "@/components/composer/SharedComposer";

const HELPER_TEXT = "No account needed · your plan in about a minute";

const SUGGESTIONS = [
  "Get more customers for my cafe",
  "Fill quiet weekday afternoons",
  "Grow my Instagram locally",
] as const;

export function HomeHero() {
  const router = useRouter();

  const handoff = (query: string) => {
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

      <div id="start" className="flex w-full scroll-mt-8 flex-col gap-3">
        <label
          htmlFor="promoting"
          className="text-sm font-medium text-foreground"
        >
          What are you promoting?
        </label>
        <SharedComposer
          variant="hero"
          inputId="promoting"
          placeholder="Paste your website or Instagram link, or describe your business"
          submitLabel="Start free"
          suggestions={SUGGESTIONS}
          onSend={handoff}
        />
        <p className="text-center text-xs text-muted-foreground sm:text-sm">
          {HELPER_TEXT}
        </p>
      </div>
    </section>
  );
}
