// "AI confetti": a burst of little agents, sparkles, doodle squiggles, doors
// and chat bubbles in the brand colours. Plain DOM + Web Animations, no
// library; every piece removes itself when it lands. Respects reduced motion.

/** Every piece is painted with a brand gradient (no flat white). */
const GRADIENTS: readonly (readonly [string, string])[] = [
  ["var(--pink)", "var(--hot)"],
  ["var(--hot)", "var(--door)"],
  ["var(--door)", "var(--pink)"],
  ["var(--pink)", "var(--door)"],
  ["var(--hot)", "var(--pink)"],
];

let gradId = 0;
/** A gradient definition plus the paint that uses it, for one piece. */
function paint(): { defs: string; fill: string } {
  const [a, b] = GRADIENTS[Math.floor(Math.random() * GRADIENTS.length)] ?? [
    "var(--pink)",
    "var(--hot)",
  ];
  const id = `oa-g-${gradId++}`;
  const angle = Math.floor(Math.random() * 360);
  return {
    defs: `<defs><linearGradient id="${id}" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" style="stop-color:${a}"/><stop offset="1" style="stop-color:${b}"/></linearGradient></defs>`,
    fill: `url(#${id})`,
  };
}

/** Shapes on a 24x24 grid; {c} is the piece's colour. */
const SHAPES: readonly ((c: string) => string)[] = [
  // agent: a little robot head with an antenna
  (c) =>
    `<path d="M12 3v3" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="2.5" r="1.6" fill="${c}"/><rect x="4" y="7" width="16" height="13" rx="4" fill="${c}"/><circle cx="9" cy="13" r="1.8" fill="currentColor"/><circle cx="15" cy="13" r="1.8" fill="currentColor"/><path d="M9.5 17h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`,
  // sparkle: four-point star
  (c) =>
    `<path d="M12 1.5c.9 5.2 2.3 6.6 7.5 7.5-5.2.9-6.6 2.3-7.5 7.5-.9-5.2-2.3-6.6-7.5-7.5 5.2-.9 6.6-2.3 7.5-7.5Z" fill="${c}" transform="translate(0 3)"/>`,
  // doodle: wavy scribble
  (c) =>
    `<path d="M2 14c2.5-5 4.5-5 6 0s3.5 5 6 0 4.5-5 8 0" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
  // the Openapp door
  (c) =>
    `<path d="M6 21V10a6 6 0 0 1 12 0v11Z" fill="${c}"/><path d="M10 21v-8a2 2 0 0 1 4 0v8" fill="currentColor"/>`,
  // chat bubble, the agent "thinking"
  (c) =>
    `<path d="M4 5h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-9l-5 4v-4H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" fill="${c}"/><circle cx="8" cy="11" r="1.4" fill="currentColor"/><circle cx="12" cy="11" r="1.4" fill="currentColor"/><circle cx="16" cy="11" r="1.4" fill="currentColor"/>`,
  // tiny spark cross, like the illustrations
  (c) =>
    `<path d="M12 3v6M12 15v6M3 12h6M15 12h6" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`,
];

/** Long curly ribbon streamer (taller than the grid; overflow shows it). */
const RIBBON = (c: string) =>
  `<path d="M12 -30c8 5-8 9 0 14s-8 9 0 14-8 9 0 14-8 9 0 14-8 9 0 14-8 9 0 14" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`;

/** Shooting star: a sparkle with a fading tail behind it (tail points left;
 * the piece is turned to face where it is flying). */
let starId = 0;
const SHOOTING_STAR = (c: string) => {
  const id = `oa-tail-${starId++}`;
  return `<defs><linearGradient id="${id}" x1="1" x2="0" y1="0" y2="0"><stop offset="0" style="stop-color:var(--pink);stop-opacity:.95"/><stop offset="1" style="stop-color:var(--hot);stop-opacity:0"/></linearGradient></defs><path d="M10 10.2 L-38 12 L10 13.8 Z" fill="url(#${id})"/><path d="M12 4.5c.6 3.4 1.5 4.3 4.9 4.9-3.4.6-4.3 1.5-4.9 4.9-.6-3.4-1.5-4.3-4.9-4.9 3.4-.6 4.3-1.5 4.9-4.9Z" fill="${c}" transform="translate(0 2.6)"/>`;
};

let layer: HTMLDivElement | null = null;
function getLayer() {
  if (layer?.isConnected) return layer;
  layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "fixed",
    inset: "0",
    pointerEvents: "none",
    zIndex: "60",
    overflow: "hidden",
  });
  document.body.appendChild(layer);
  return layer;
}

const pick = <T>(a: readonly T[]) =>
  a[Math.floor(Math.random() * a.length)] as T;
const rand = (min: number, max: number) => min + Math.random() * (max - min);

type Options = {
  /** How many pieces. */
  count?: number;
  /** Spread the launch points across the element's width (for wide logos). */
  spread?: boolean;
  /** How strong the throw is, 1 = normal. */
  power?: number;
  /** Fountain mode: shoot this many px straight up, then fall back down past the start. */
  rise?: number;
  /** Piece size range in px. */
  size?: [number, number];
};

/** Throw a burst of AI confetti out of an element. */
export function agentConfetti(el: Element, opts: Options = {}) {
  if (typeof window === "undefined") return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const {
    count = 28,
    spread = false,
    power = 1,
    rise,
    size: sz = [18, 32],
  } = opts;
  const box = el.getBoundingClientRect();
  const root = getLayer();
  const n = reduced ? Math.min(18, count) : count;

  for (let i = 0; i < n; i++) {
    const size = rand(sz[0], sz[1]);
    const x0 = spread
      ? rand(box.left, box.right)
      : box.left + box.width / 2 + rand(-12, 12);
    const y0 = spread
      ? box.top + rand(0, box.height * 0.6)
      : box.top + box.height / 2;
    const g = rise ? 620 : 900;
    let vx: number;
    let vy: number;
    let life: number;
    if (rise) {
      // Fountain: up to a random height near `rise`, then all the way down.
      const h = rise * rand(0.55, 1);
      vy = -Math.sqrt(2 * g * h);
      vx = rand(-140, 140);
      const tUp = -vy / g;
      life = (tUp + Math.sqrt((2 * (h + 160)) / g)) * 1000;
    } else {
      const angle = rand(-Math.PI * 0.85, -Math.PI * 0.15); // upward fan
      const speed = rand(180, 420) * power;
      vx = Math.cos(angle) * speed;
      vy = Math.sin(angle) * speed;
      life = rand(1300, 2100);
    }
    const spin = rand(-540, 540);

    // Mix: mostly agent pieces, plus long ribbons and shooting stars.
    const roll = Math.random();
    const kind = roll < 0.18 ? "ribbon" : roll < 0.3 ? "star" : "piece";
    const draw =
      kind === "ribbon"
        ? RIBBON
        : kind === "star"
          ? SHOOTING_STAR
          : pick(SHAPES);
    const p = paint();
    const piece = document.createElement("div");
    const px = kind === "ribbon" ? size * 1.3 : size;
    piece.innerHTML = `<svg viewBox="0 0 24 24" width="${px}" height="${px}" overflow="visible">${p.defs}${draw(p.fill)}</svg>`;
    Object.assign(piece.style, {
      position: "absolute",
      color: "var(--ink)",
      left: `${x0 - size / 2}px`,
      top: `${y0 - size / 2}px`,
      willChange: "transform, opacity",
    });
    root.appendChild(piece);

    if (reduced) {
      piece
        .animate(
          [
            { opacity: 0, transform: "translateY(0)" },
            { opacity: 1, transform: "translateY(-8px)" },
            { opacity: 0, transform: "translateY(-16px)" },
          ],
          { duration: 1200 },
        )
        .finished.then(
          () => piece.remove(),
          () => piece.remove(),
        );
      continue;
    }

    // Ballistic path with gravity, sampled into keyframes; a little sway.
    const frames: Keyframe[] = [];
    const steps = rise ? 24 : 14;
    for (let k = 0; k <= steps; k++) {
      const t = (k / steps) * (life / 1000);
      const sway = Math.sin(t * 6 + i) * 10 * (k / steps);
      // Stars face their direction of travel; ribbons flutter as they fall.
      const turn =
        kind === "star"
          ? (Math.atan2(vy + g * t, vx) * 180) / Math.PI
          : kind === "ribbon"
            ? spin * 0.35 * t
            : spin * t;
      const flutter =
        kind === "ribbon" ? ` scaleX(${Math.cos(t * 9 + i).toFixed(2)})` : "";
      frames.push({
        transform: `translate(${(vx * t + sway).toFixed(1)}px, ${(vy * t + 0.5 * g * t * t).toFixed(1)}px) rotate(${turn.toFixed(0)}deg) scale(${k === 0 ? 0.3 : 1})${flutter}`,
        opacity: k > steps * 0.85 ? 1 - (k - steps * 0.85) / (steps * 0.15) : 1,
      });
    }
    piece
      .animate(frames, { duration: life, easing: "linear", fill: "forwards" })
      .finished.then(
        () => piece.remove(),
        () => piece.remove(),
      );
  }
}

/** Hover bursts are throttled so moving across an element doesn't flood it. */
export function throttle<T extends unknown[]>(
  fn: (...a: T) => void,
  ms: number,
) {
  let last = 0;
  return (...a: T) => {
    const now = Date.now();
    if (now - last < ms) return;
    last = now;
    fn(...a);
  };
}
