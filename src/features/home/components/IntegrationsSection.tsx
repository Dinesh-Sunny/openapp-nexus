"use client";

// Section 4: what Openapp plugs into. A split layout mirrored from the hero
// (moving flow left, text right) so it doesn't look like the centred sections above it.
// Inspired by affectUI's Integration Flow, built our own: the Openapp logo on
// the left, real tools gliding along a curve on the right, a light beam linking
// the one in focus. Only tools with real logos; no stand-ins.
import { ArrowRightIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AppLogo } from "@/components/brand/AppLogo";
import { Doodle, useInView } from "@/components/brand/doodles";
import { SilkGradient } from "@/components/brand/SilkGradient";

type Item = { name: string; use: string; href: string };

const MCP = "/connect";
const CONNECT = "/connections";

const ITEMS: readonly Item[] = [
  { name: "Claude Code", use: "Run your Goals from the terminal", href: MCP },
  { name: "Codex", use: "Find work and plan Goals", href: MCP },
  { name: "Claude", use: "Agents run on your own plan", href: CONNECT },
  { name: "Cursor", use: "One-click install", href: MCP },
  { name: "X", use: "Drafts ready, you post", href: CONNECT },
  { name: "Gemini CLI", use: "Ask Openapp from the terminal", href: MCP },
  { name: "Gemini", use: "Agents run on your own plan", href: CONNECT },
  { name: "Windsurf", use: "Openapp tools in your editor", href: MCP },
  { name: "Instagram", use: "Post and read comments", href: CONNECT },
  { name: "GitHub Copilot", use: "Openapp tools in Copilot chat", href: MCP },
  { name: "Buffer", use: "Post everywhere at once", href: CONNECT },
  { name: "JetBrains", use: "Openapp in your IDE", href: MCP },
  { name: "Google", use: "Reviews and Calendar", href: CONNECT },
  { name: "Claude Desktop", use: "Talk to your Goals", href: MCP },
  { name: "Stripe", use: "Pay for credits safely", href: "/pricing" },
];

const STEP_MS = 2400;

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** Signed distance from the item in focus, wrapped around the list. */
function wrap(d: number, n: number) {
  let o = d % n;
  if (o > n / 2) o -= n;
  if (o < -n / 2) o += n;
  return o;
}

const SPACING = 0.2; // radians between pills on the curve
const VISIBLE = 3.2; // pills beyond this many steps are hidden
const LOGO_C = 28; // px from a pill's left edge to its logo centre

type Geo = {
  w: number;
  h: number;
  ax: number;
  cx: number;
  cy: number;
  r: number;
};

/** The curve: part of a big circle whose left-most point (the apex) sits
 * just right of the Openapp logo. Pills ride on it by angle. */
function geometry(w: number, h: number, hubRight: number): Geo {
  const ax = Math.min(w * 0.55, hubRight + Math.max(48, w * 0.1));
  const r = h * 0.95;
  return { w, h, ax, cx: ax + r, cy: h / 2, r };
}

function point(g: Geo, angle: number) {
  return { x: g.cx - g.r * Math.cos(angle), y: g.cy + g.r * Math.sin(angle) };
}

function arcPath(g: Geo) {
  const pts: string[] = [];
  for (let k = 0; k <= 48; k++) {
    const p = point(g, -1.2 + (2.4 * k) / 48);
    pts.push(`${k ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`);
  }
  return pts.join(" ");
}

function Flow() {
  const reduced = useReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>();
  const hubRef = useRef<HTMLAnchorElement>(null);
  const beamRef = useRef<HTMLSpanElement>(null);
  const pillRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [focus, setFocus] = useState(0);
  const paused = useRef(false);
  const phase = useRef(0);
  const target = useRef(0);

  // Measure the stage so the curve and the pills share one geometry.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const hub = hubRef.current;
      const hubRight = hub
        ? hub.offsetLeft + hub.offsetWidth
        : el.clientWidth * 0.35;
      setGeo(geometry(el.clientWidth, el.clientHeight, hubRight));
    };
    measure();
    // Re-measure when the stage or the logo changes size (the logo image can
    // load after the first measure, e.g. when coming back to this page).
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (hubRef.current) ro.observe(hubRef.current);
    return () => ro.disconnect();
  }, [ref]);

  // Step to the next tool on a timer; the frame loop glides there along the curve.
  useEffect(() => {
    if (reduced || !inView) return;
    const t = setInterval(() => {
      if (!paused.current) target.current += 1;
    }, STEP_MS);
    return () => clearInterval(t);
  }, [reduced, inView]);

  useEffect(() => {
    if (!geo) return;
    const n = ITEMS.length;
    let raf = 0;
    let shown = -1;
    const frame = () => {
      phase.current += (target.current - phase.current) * (reduced ? 1 : 0.06);
      if (Math.abs(target.current - phase.current) < 0.001)
        phase.current = target.current;
      pillRefs.current.forEach((li, i) => {
        if (!li) return;
        const o = wrap(i - phase.current, n);
        const p = point(geo, o * SPACING);
        const d = Math.abs(o);
        const a = d > VISIBLE ? 0 : Math.max(0, 1 - d * 0.3);
        li.style.transform = `translate(${(p.x - LOGO_C).toFixed(1)}px, ${(p.y - LOGO_C).toFixed(1)}px) scale(${(1 - Math.min(d, 3) * 0.05).toFixed(3)})`;
        li.style.opacity = a.toFixed(3);
        li.style.visibility = a === 0 ? "hidden" : "visible";
      });
      const f = ((Math.round(phase.current) % n) + n) % n;
      if (f !== shown) {
        shown = f;
        setFocus(f);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [geo, reduced]);

  // The beam runs from the logo to the curve's apex (re-set after each replay).
  // biome-ignore lint/correctness/useExhaustiveDependencies: focus remounts the beam
  useEffect(() => {
    const beam = beamRef.current;
    const hub = hubRef.current;
    if (!beam || !hub || !geo) return;
    const from = hub.offsetLeft + hub.offsetWidth + 10;
    beam.style.left = `${from}px`;
    beam.style.width = `${Math.max(0, geo.ax - from - 8)}px`;
  }, [geo, focus]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hover and focus only pause the animation
    <div
      ref={ref}
      className="int-flow brand-dark relative isolate h-112 overflow-hidden text-foreground lg:order-1 lg:h-full lg:min-h-160"
      onPointerEnter={() => {
        paused.current = true;
      }}
      onPointerLeave={() => {
        paused.current = false;
      }}
      onFocus={() => {
        paused.current = true;
      }}
      onBlur={() => {
        paused.current = false;
      }}
    >
      <SilkGradient className="absolute inset-0 -z-10 size-full" />
      {/* Openapp, the hub */}
      <Link
        ref={hubRef}
        href="/studio"
        aria-label="Open Openapp Studio"
        className="int-hub focus-ring absolute top-1/2 left-6 z-10 -translate-y-1/2 rounded-lg sm:left-10"
      >
        {/* biome-ignore lint/performance/noImgElement: brand SVG */}
        <img
          src="/brand/openapp-logo-dark-trim.svg"
          alt="Openapp"
          width={616}
          height={105}
          className="int-hub-logo"
        />
      </Link>

      <span ref={beamRef} key={focus} aria-hidden className="int-beam" />

      {geo ? (
        <svg
          aria-hidden
          viewBox={`0 0 ${geo.w} ${geo.h}`}
          className="pointer-events-none absolute inset-0 size-full"
        >
          <path
            d={arcPath(geo)}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.35"
            strokeDasharray="3 6"
          />
        </svg>
      ) : null}

      <ul aria-label="Tools Openapp connects to" className="contents">
        {ITEMS.map((item, i) => {
          const d = Math.abs(wrap(i - focus, ITEMS.length));
          return (
            <li
              key={item.name}
              ref={(el) => {
                pillRefs.current[i] = el;
              }}
              data-active={d === 0 || undefined}
              aria-hidden={d > 2}
              className="int-pill absolute top-0 left-0 opacity-0"
            >
              <Link
                href={item.href as Route}
                tabIndex={d > 2 ? -1 : 0}
                aria-label={`${item.name}: ${item.use}`}
                className="focus-ring flex items-center gap-3 rounded-full py-2 pr-5 pl-2"
              >
                <AppLogo
                  name={item.name}
                  size="md"
                  className="rounded-full ring-0"
                />
                <span className="flex flex-col leading-tight">
                  <span className="font-semibold whitespace-nowrap">
                    {item.name}
                  </span>
                  <span className="text-xs whitespace-nowrap text-muted-foreground">
                    {item.use}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function IntegrationsSection() {
  return (
    <section
      id="integrations"
      aria-labelledby="integrations-title"
      className="brand grid grid-cols-1 bg-background text-foreground lg:grid-cols-2"
    >
      <div className="flex flex-col items-start justify-center gap-6 px-6 py-16 sm:px-10 sm:py-20 lg:order-2 lg:px-16">
        <h2
          id="integrations-title"
          className="text-5xl leading-none font-bold tracking-tighter text-balance sm:text-6xl"
        >
          Plugs into what you already use.
        </h2>
        <p className="max-w-md text-lg leading-relaxed text-muted-foreground">
          Open it from your <Doodle kind="scribble">AI tool</Doodle>, run agents
          on your own plan, post through the apps you know.
        </p>
        <Link
          href={MCP}
          className="motion-colors focus-ring group inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 font-semibold text-background hover:opacity-90"
        >
          Connect your AI tool
          <ArrowRightIcon
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>
      </div>
      <Flow />
    </section>
  );
}
