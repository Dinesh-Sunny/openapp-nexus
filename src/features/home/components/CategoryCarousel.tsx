"use client";

// The Explore categories on a slowly turning 3D ring: cards stand on a
// curve, the front one is full size and bright, the ones round the side
// turn away and dim. It turns on its own, pauses on hover, can be stepped
// with the arrows or dragged, and every card opens Explore on that category.
import { ArrowLeftIcon, ArrowRightIcon, ArrowUpRightIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { HomeCategory } from "../server/categories.ts";

const TONES = ["ink", "door", "pink", "hot", "paper"] as const;
const SPEED = 6; // degrees per second when turning on its own

type Card = {
  name: string;
  category: string;
  tone: (typeof TONES)[number];
  open: number;
  wins: number;
  href: string;
  all?: boolean;
};

/** Deal subcategories round-robin across categories so neighbours differ. */
function interleave(categories: HomeCategory[]) {
  const out: {
    c: HomeCategory;
    ci: number;
    s: HomeCategory["subs"][number];
  }[] = [];
  const max = Math.max(0, ...categories.map((c) => c.subs.length));
  for (let k = 0; k < max; k++)
    categories.forEach((c, ci) => {
      const s = c.subs[k];
      if (s) out.push({ c, ci, s });
    });
  return out;
}

export function CategoryCarousel({
  categories,
}: {
  categories: HomeCategory[];
}) {
  // One small card per subcategory (real numbers), coloured by its category.
  const cards: Card[] = [
    ...interleave(categories).map(({ c, ci, s }) => ({
      name: s.name,
      category: c.name,
      tone: TONES[ci % TONES.length] ?? "ink",
      open: s.open,
      wins: s.wins,
      href: `/trends?category=${encodeURIComponent(c.name)}&subcategory=${encodeURIComponent(s.name)}`,
    })),
    {
      name: "Everything in Explore",
      category: "All categories",
      tone: "pink",
      open: 0,
      wins: 0,
      href: "/trends",
      all: true,
    },
  ];
  const n = cards.length;
  const step = 360 / n;
  const stage = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const angle = useRef(0);
  const target = useRef<number | null>(null);
  const paused = useRef(false);
  const drag = useRef<{ x: number; a: number } | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let raf = 0;
    let last = performance.now();
    const radius = () => {
      const w = stage.current?.clientWidth ?? 1000;
      const fit = (cards.length * 13 * 16 * 1.12) / (2 * Math.PI);
      return Math.max(fit, Math.min(760, w * 0.5));
    };
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (target.current !== null) {
        const d = target.current - angle.current;
        angle.current += d * 0.12;
        if (Math.abs(d) < 0.05) {
          angle.current = target.current;
          target.current = null;
        }
      } else if (!paused.current && !drag.current && !reduced) {
        angle.current += SPEED * dt;
      }
      const r = radius();
      items.current.forEach((li, i) => {
        if (!li) return;
        // This card's angle on the ring, -180..180 with 0 at the front.
        let a = (i * step - angle.current) % 360;
        if (a > 180) a -= 360;
        if (a < -180) a += 360;
        const rad = (a * Math.PI) / 180;
        const front = Math.cos(rad); // 1 at the front, -1 at the back
        const x = Math.sin(rad) * r;
        const z = (front - 1) * r;
        li.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${a.toFixed(1)}deg)`;
        li.style.opacity = Math.max(0, front * 1.15).toFixed(3);
        li.style.zIndex = String(Math.round(front * 100) + 100);
        li.style.visibility = front < 0.02 ? "hidden" : "visible";
        li.style.pointerEvents = front > 0.55 ? "auto" : "none";
        li.dataset.front = front > 0.97 ? "1" : "";
      });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [step, cards.length]);

  const go = (dir: 1 | -1) => {
    // Snap to the next card on the ring.
    const base = Math.round(angle.current / step) * step;
    target.current = base + dir * step;
  };

  return (
    <div className="flex flex-col items-center gap-8">
      <div
        ref={stage}
        className="cat-stage relative h-104 w-full"
        onPointerEnter={() => {
          paused.current = true;
        }}
        onPointerLeave={() => {
          paused.current = false;
          drag.current = null;
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, a: angle.current };
          moved.current = false;
        }}
        onClickCapture={(e) => {
          // A drag is not a click: don't open the card under the pointer.
          if (moved.current) {
            e.preventDefault();
            e.stopPropagation();
            moved.current = false;
          }
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dx = e.clientX - drag.current.x;
          if (Math.abs(dx) > 4) {
            moved.current = true;
            angle.current = drag.current.a - dx * 0.25;
          }
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
      >
        <ul
          aria-label="Categories in Explore"
          className="cat-ring absolute inset-0"
        >
          {cards.map((c, i) => (
            <li
              key={`${c.category}-${c.name}`}
              ref={(el) => {
                items.current[i] = el;
              }}
              className="cat-slot absolute top-1/2 left-1/2"
            >
              <Link
                href={c.href as Route}
                draggable={false}
                className={`cat-card3d cat-tone-${c.tone} focus-ring flex h-full flex-col justify-between rounded-2xl p-4`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="text-xs font-medium opacity-75">
                    {c.category}
                  </span>
                  <span className="cat-arrow flex size-7 shrink-0 items-center justify-center rounded-full">
                    <ArrowUpRightIcon className="size-3.5" aria-hidden />
                  </span>
                </span>
                <span className="flex flex-col gap-3">
                  <span className="text-lg leading-tight font-bold tracking-tight text-balance">
                    {c.name}
                  </span>
                  {c.all ? (
                    <span className="text-xs opacity-80">
                      Every prize, grant, gig and stream.
                    </span>
                  ) : (
                    <span className="flex gap-4 text-xs">
                      {c.open > 0 ? (
                        <span>
                          <span className="text-base font-bold">{c.open}</span>{" "}
                          <span className="opacity-75">open</span>
                        </span>
                      ) : null}
                      {c.wins > 0 ? (
                        <span>
                          <span className="text-base font-bold">{c.wins}</span>{" "}
                          <span className="opacity-75">wins</span>
                        </span>
                      ) : null}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label="Previous category"
          onClick={() => go(-1)}
          className="motion-colors focus-ring flex size-11 items-center justify-center rounded-full border border-border hover:bg-card"
        >
          <ArrowLeftIcon className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Next category"
          onClick={() => go(1)}
          className="motion-colors focus-ring flex size-11 items-center justify-center rounded-full border border-border hover:bg-card"
        >
          <ArrowRightIcon className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
