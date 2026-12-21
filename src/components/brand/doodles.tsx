"use client";

// Openapp doodles: hand-drawn marks on words (underline, circle, arrow,
// sparkle). They draw themselves in, once, when they scroll into view.
// One stroke weight and round ends everywhere, so they match the door
// illustrations (door-illustrations.tsx).
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Adds `is-in` once the element is on screen, so `.doodle-draw` animates. */
export function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView]);
  return { ref, inView };
}

const STROKE = {
  fill: "none",
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  vectorEffect: "non-scaling-stroke",
  pathLength: 1,
  "data-draw": "",
} as const;

/** Stagger: each step draws 350ms after the one before. */
const STEP = ["", "doodle-step-1", "doodle-step-2", "doodle-step-3"] as const;

type Kind = "underline" | "circle" | "scribble";

/**
 * A word or phrase with a doodle on it. `step` staggers several marks in one
 * sentence so they draw one after another.
 */
export function Doodle({
  kind,
  children,
  step = 0,
  className,
}: {
  kind: Kind;
  children: ReactNode;
  step?: 0 | 1 | 2 | 3;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>();
  return (
    <span
      ref={ref}
      className={cn(
        "doodle-draw relative inline-block whitespace-nowrap",
        inView && "is-in",
        STEP[step],
        className,
      )}
    >
      <span className="relative z-10">{children}</span>
      {kind === "underline" ? (
        <svg
          aria-hidden
          viewBox="0 0 200 20"
          preserveAspectRatio="none"
          className="absolute -bottom-2 left-0 h-3 w-full stroke-highlight"
        >
          <path {...STROKE} d="M3 13 C 40 6, 70 16, 105 9 S 170 7, 197 11" />
        </svg>
      ) : kind === "circle" ? (
        <span aria-hidden className="absolute -inset-x-3 -inset-y-2">
          <svg
            aria-hidden
            viewBox="0 0 200 80"
            preserveAspectRatio="none"
            className="size-full stroke-highlight"
          >
            <path
              {...STROKE}
              d="M150 10 C 110 2, 40 4, 14 26 C -6 46, 30 74, 100 74 C 170 74, 198 52, 186 30 C 176 12, 130 6, 92 8"
            />
          </svg>
        </span>
      ) : (
        <svg
          aria-hidden
          viewBox="0 0 200 20"
          preserveAspectRatio="none"
          className="absolute -bottom-2.5 left-0 h-4 w-full stroke-highlight"
        >
          <path
            {...STROKE}
            d="M3 10 C 12 3, 20 17, 30 10 S 48 3, 58 10 S 76 17, 86 10 S 104 3, 114 10 S 132 17, 142 10 S 160 3, 170 10 S 188 17, 197 10"
          />
        </svg>
      )}
    </span>
  );
}

/** A small curved arrow pointing at what follows. */
export function DoodleArrow({
  className,
  step = 0,
}: {
  className?: string;
  step?: 0 | 1 | 2 | 3;
}) {
  const { ref, inView } = useInView<SVGSVGElement>();
  return (
    <svg
      ref={ref}
      aria-hidden
      viewBox="0 0 64 48"
      className={cn(
        "doodle-draw inline-block h-8 w-10 stroke-highlight",
        inView && "is-in",
        STEP[step],
        className,
      )}
    >
      <path {...STROKE} d="M4 8 C 18 40, 40 42, 56 28" />
      <path {...STROKE} d="M44 24 L 57 27 L 52 39" />
    </svg>
  );
}

/** Three short rays: something just sparked. */
export function DoodleSpark({
  className,
  step = 0,
}: {
  className?: string;
  step?: 0 | 1 | 2 | 3;
}) {
  const { ref, inView } = useInView<SVGSVGElement>();
  return (
    <svg
      ref={ref}
      aria-hidden
      viewBox="0 0 40 40"
      className={cn(
        "doodle-draw inline-block size-7 stroke-highlight",
        inView && "is-in",
        STEP[step],
        className,
      )}
    >
      <path {...STROKE} d="M20 4 L 20 14" />
      <path {...STROKE} d="M34 12 L 27 18" />
      <path {...STROKE} d="M6 12 L 13 18" />
    </svg>
  );
}
