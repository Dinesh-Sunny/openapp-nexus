"use client";

// Footer (after Recraft's): links and the "built during" credit on top, a
// hairline, the copyright, then the Openapp logo as big as the page is wide,
// sitting flush on the bottom edge. Behind it, our own slow glow in plum,
// pink and the logo's door blue, leaning toward the pointer. No pulsing.
import Link from "next/link";
import { useMemo, useRef } from "react";
import { agentConfetti, throttle } from "@/components/brand/agent-confetti";

const LINKS = [
  { label: "Explore", href: "/trends" },
  { label: "Get hired", href: "/get-hired" },
  { label: "Use in AI tools", href: "/connect" },
  { label: "Pricing", href: "/pricing" },
  { label: "Open Studio", href: "/studio" },
] as const;

/** Confetti shoots from the element up past the top of the footer, near the
 * top of the screen, then falls back down. */
function riseTo(el: Element) {
  const top = el.getBoundingClientRect().top;
  return Math.max(240, top - 40);
}

export function HomeFooter() {
  const ref = useRef<HTMLElement>(null);
  // AI confetti: hovering the big logo or the Fireworks credit throws a
  // burst; every click on the logo throws another, bigger one.
  const hoverBurst = useMemo(
    () =>
      throttle(
        (el: Element, spread: boolean) =>
          agentConfetti(el, {
            count: spread ? 40 : 26,
            spread,
            rise: riseTo(el),
            size: [22, 38],
          }),
        1200,
      ),
    [],
  );
  const follow = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    el.style.setProperty(
      "--mx",
      `${((e.clientX - box.left) / box.width) * 100}%`,
    );
    el.style.setProperty(
      "--my",
      `${((e.clientY - box.top) / box.height) * 100}%`,
    );
  };
  return (
    <footer
      ref={ref}
      onPointerMove={follow}
      className="brand brand-glow-floor door-cursor relative isolate overflow-hidden bg-background text-foreground"
    >
      {/* One centred column: links, the Fireworks credit, the big logo, the
          copyright - everything on the same axis. */}
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-10 px-6 pt-20 sm:px-10 lg:px-16">
        <nav aria-label="Footer">
          <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3">
            {LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="motion-colors focus-ring rounded-md text-base font-medium text-muted-foreground hover:text-foreground"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <a
          href="https://ultra-fast-buildathon.fireworks.ai/"
          target="_blank"
          rel="noreferrer"
          onPointerEnter={(e) => hoverBurst(e.currentTarget, false)}
          className="build-glow group motion-colors focus-ring inline-flex w-fit flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-full border border-border bg-background px-5 py-2.5 text-sm hover:border-primary"
        >
          <span className="text-muted-foreground group-hover:text-foreground">
            Built during the
          </span>
          {/* biome-ignore lint/performance/noImgElement: partner wordmark SVG */}
          <img
            src="/brand/partners/fireworks-wordmark-ink.svg"
            alt="Fireworks AI"
            className="h-3.5 w-auto"
          />
          <span className="font-semibold">Ultra-fast Buildathon</span>
        </a>
      </div>
      <button
        type="button"
        aria-label="Openapp - click for confetti"
        onPointerEnter={(e) => hoverBurst(e.currentTarget, true)}
        onClick={(e) =>
          agentConfetti(e.currentTarget, {
            count: 56,
            spread: true,
            rise: riseTo(e.currentTarget),
            size: [22, 40],
          })
        }
        className="focus-ring mx-auto mt-12 block w-full max-w-6xl px-6 pt-4 sm:px-10 lg:px-16"
      >
        {/* biome-ignore lint/performance/noImgElement: brand SVG at full width */}
        <img
          src="/brand/openapp-logo-trim.svg"
          alt=""
          className="logo-float h-auto w-full"
        />
      </button>
      <p className="pt-6 pb-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Openapp.ai
      </p>
    </footer>
  );
}
