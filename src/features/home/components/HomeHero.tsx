"use client";

// Home hero: exactly one screen at any size, split in two (after Ideogram).
// Left (dark): the brand logo, one big title whose last word cross-fades in
// place (nothing moves up or down), and the AI tools Openapp works inside,
// scrolling past at the bottom. Right: full-height art. Top right: Open Studio
// and the menu. A small bobbing arrow takes people to the next section.
import { ArrowDownIcon, MenuIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppLogo } from "@/components/brand/AppLogo";
import { agentConfetti, throttle } from "@/components/brand/agent-confetti";
import { SilkGradient } from "@/components/brand/SilkGradient";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScreenReveal } from "./ScreenReveal.tsx";

export type HeroArt =
  | { kind: "video"; src: string; poster?: string }
  | { kind: "image"; src: string }
  | { kind: "none" };

/** The word that changes at the end of the title. */
const WINS = ["prizes.", "passive income.", "paid gigs.", "grants."] as const;

/** AI tools Openapp plugs into through MCP, with their brand marks. */
const TOOLS = [
  "Claude Code",
  "Codex",
  "Gemini CLI",
  "Cursor",
  "Windsurf",
  "GitHub Copilot",
  "VS Code",
  "Claude Desktop",
  "JetBrains",
] as const;

const MENU = [
  { label: "Explore", href: "/trends" },
  { label: "Why Openapp", href: "#problem" },
  { label: "AI agents", href: "#agents" },
  { label: "Get hired", href: "/get-hired" },
  { label: "Use in AI tools", href: "/connect" },
  { label: "Pricing", href: "/pricing" },
  { label: "Sign in", href: "/studio" },
] as const;

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = () => setReduced(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** Last word cross-fades in one fixed spot: the old one fades out as the new one fades in. */
/** Hovering the logo throws a small burst of AI confetti (at most every 1.5s). */
const logoBurst = throttle(
  (el: Element) => agentConfetti(el, { count: 16, power: 0.7 }),
  1500,
);

/** With a `beat`, the word changes on the same beat as the screen on the
 * right (one clock for the hero); without one it keeps its own timer. */
function Title({ beat }: { beat?: number }) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState({ now: 0, before: -1 });
  const advance = () =>
    setStep((s) => ({ now: (s.now + 1) % WINS.length, before: s.now }));
  // biome-ignore lint/correctness/useExhaustiveDependencies: advance on each new beat only
  useEffect(() => {
    if (beat === undefined || beat === 0 || reduced) return;
    advance();
  }, [beat]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: own timer only when there is no shared beat
  useEffect(() => {
    if (reduced || beat !== undefined) return;
    const timer = setInterval(advance, 2800);
    return () => clearInterval(timer);
  }, [reduced, beat === undefined]);
  return (
    <h1 id="home-title" className="hero-title font-bold tracking-tighter">
      Let AI agents win&nbsp;you{" "}
      <span className="sr-only">{WINS.join(" ")}</span>
      <span aria-hidden className="hero-word-slot text-primary">
        {step.before >= 0 ? (
          <span key={`out-${step.before}`} className="hero-word-out">
            {WINS[step.before]}
          </span>
        ) : null}
        <span
          key={`in-${step.now}`}
          className={step.before >= 0 ? "hero-word-in" : undefined}
        >
          {WINS[step.now]}
        </span>
      </span>
    </h1>
  );
}

function Menu() {
  return (
    <Sheet>
      <SheetTrigger
        aria-label="Open menu"
        className="motion-colors focus-ring inline-flex size-11 items-center justify-center rounded-full bg-background text-foreground hover:bg-card"
      >
        <MenuIcon className="size-5" aria-hidden />
      </SheetTrigger>
      <SheetContent side="right" className="brand brand-dark w-80 gap-0 p-6">
        <SheetTitle className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
          Menu
        </SheetTitle>
        <nav aria-label="Main" className="mt-8 flex flex-col">
          {MENU.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="motion-colors focus-ring flex min-h-14 items-center border-b border-border text-2xl font-semibold tracking-tight hover:text-primary"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}

function ToolsMarquee() {
  return (
    <Link
      href="/connect"
      className="focus-ring group flex min-w-0 flex-col gap-4"
      aria-label="Works inside Claude Code, Codex, Gemini CLI, Cursor and other AI tools - set it up"
    >
      <span className="text-sm text-muted-foreground motion-colors group-hover:text-foreground">
        Works inside the AI tools you already use
      </span>
      <span aria-hidden className="overflow-hidden">
        <span className="marquee-track flex w-max items-center gap-10">
          {[...TOOLS, ...TOOLS].map((tool, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: the list is shown twice for the loop
              key={`${tool}-${i}`}
              className="flex items-center gap-3 whitespace-nowrap"
            >
              <AppLogo name={tool} size="sm" />
              <span className="text-xl font-semibold tracking-tight text-muted-foreground">
                {tool}
              </span>
            </span>
          ))}
        </span>
      </span>
    </Link>
  );
}

function Art({ art, onBeat }: { art: HeroArt; onBeat: () => void }) {
  if (art.kind === "video")
    return (
      <video
        className="size-full object-cover"
        src={art.src}
        poster={art.poster}
        autoPlay
        muted
        loop
        playsInline
        aria-hidden
      />
    );
  if (art.kind === "image")
    // biome-ignore lint/performance/noImgElement: full-bleed art, any size the brand drops in
    return <img className="size-full object-cover" src={art.src} alt="" />;
  return <ScreenReveal onStep={onBeat} />;
}

function ScrollCue() {
  const [pressed, setPressed] = useState(false);
  return (
    <button
      type="button"
      aria-label="Scroll to the next section"
      onClick={() => {
        setPressed(true);
        setTimeout(() => setPressed(false), 300);
        document.getElementById("problem")?.scrollIntoView();
      }}
      className="focus-ring hero-bob absolute bottom-6 left-1/2 z-10 rounded-full"
    >
      <span
        className={`hero-glow motion-ui flex size-11 items-center justify-center rounded-full bg-background text-foreground ring-1 ring-border hover:bg-card ${
          pressed ? "scale-90" : ""
        }`}
      >
        <ArrowDownIcon className="size-4" aria-hidden />
      </span>
    </button>
  );
}

export function HomeHero({ art }: { art: HeroArt }) {
  // One clock: the title word and the screen on the right change together.
  const [beat, setBeat] = useState(0);
  const shared = art.kind === "none";
  return (
    <section
      aria-labelledby="home-title"
      className="hero-scale brand-dark relative isolate grid grid-cols-1 h-svh min-h-120 overflow-x-clip bg-background text-foreground lg:grid-cols-2"
    >
      <SilkGradient className="hero-silk absolute inset-0 -z-10 size-full" />
      <div className="flex min-h-0 min-w-0 flex-col">
        <header className="flex h-24 shrink-0 items-center px-6 sm:px-10 lg:px-16">
          <Link
            href="/"
            aria-label="Openapp home"
            onPointerEnter={(e) => logoBurst(e.currentTarget)}
            className="hero-logo-fx focus-ring inline-flex items-end rounded-lg"
          >
            {/* biome-ignore lint/performance/noImgElement: brand SVG */}
            <img
              src="/brand/openapp-mark.svg"
              alt=""
              className="hero-logo hero-logo-mark"
            />
            {/* biome-ignore lint/performance/noImgElement: brand SVG */}
            <img
              src="/brand/openapp-wordmark-dark.svg"
              alt=""
              className="hero-logo hero-logo-word max-sm:hidden"
            />
          </Link>
        </header>
        <div className="flex min-h-0 flex-1 items-center px-6 sm:px-10 lg:px-16">
          <div className="flex min-w-0 flex-col gap-5">
            <a
              href="https://fireworks.ai/"
              target="_blank"
              rel="noreferrer"
              className="motion-colors focus-ring hero-credit inline-flex w-fit items-center rounded-full border border-border text-muted-foreground opacity-80 hover:text-foreground hover:opacity-100"
            >
              Powered by
              {/* biome-ignore lint/performance/noImgElement: partner wordmark SVG */}
              <img
                src="/brand/partners/fireworks-wordmark-white.svg"
                alt="Fireworks AI"
              />
              <span className="font-medium text-foreground">Nexus</span>
            </a>
            <Title beat={shared ? beat : undefined} />
          </div>
        </div>
        <div className="shrink-0 px-6 pt-4 pb-24 sm:px-10 lg:px-16 lg:pb-10">
          <ToolsMarquee />
        </div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <Art art={art} onBeat={() => setBeat((b) => b + 1)} />
      </div>
      <div className="absolute top-6 right-6 z-10 flex items-center gap-2 sm:right-10">
        <Button
          className="h-11 rounded-full bg-background px-5 font-semibold text-foreground hover:bg-card"
          nativeButton={false}
          render={<Link href="/studio" />}
        >
          Open Studio
        </Button>
        <Menu />
      </div>
      <ScrollCue />
    </section>
  );
}
