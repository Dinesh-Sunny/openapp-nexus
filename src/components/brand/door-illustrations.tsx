// Openapp illustration set: every picture is built around the door from the
// logo (an arch with a rounded top). One recipe for all of them, so they read
// as one family:
// - plum ink outline, 3px, round ends (stroke-ink, fixed in every theme);
//   the ground line and sparkles take the page's text colour
// - the door itself in the logo's blue (fill-door), the light beyond it pink
//   (fill-accent), paper-white highlights (fill-paper)
// - a hand-drawn ground line and two or three sparkles
// - 160 x 160 canvas, the doorway always in the same place
import { cn } from "@/lib/utils";

const INK = {
  fill: "none",
  strokeWidth: 3,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** The logo's arch: a doorway x, y (top-left), width w, height h. */
function arch(x: number, y: number, w: number, h: number) {
  const r = w / 2;
  return `M${x} ${y + h} V${y + r} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h} Z`;
}

function Frame({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 160 160"
      role="img"
      aria-label={title}
      className={cn("illo stroke-ink", className)}
    >
      <title>{title}</title>
      {children}
    </svg>
  );
}

function Ground() {
  return (
    <path
      className="illo-ground stroke-current"
      {...INK}
      d="M14 136 C 40 133, 70 138, 98 135 S 136 134, 146 136"
    />
  );
}

function Spark({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        {...INK}
        className="illo-spark stroke-current"
        d="M0 -7 V-3 M0 3 V7 M-7 0 H-3 M3 0 H7"
      />
    </g>
  );
}

/** The doorway, light beyond it, and the door swung open on its hinge. */
function OpenDoorway({ light = true }: { light?: boolean }) {
  return (
    <>
      <path
        d={arch(54, 34, 56, 102)}
        className={light ? "fill-accent" : "fill-ink"}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path
        d="M54 136 L 36 144 L 36 66 C 36 50, 44 42, 54 40 Z"
        className="fill-door"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <circle cx="42" cy="96" r="2.5" className="fill-paper" strokeWidth={2} />
      {light ? (
        <path
          d="M54 136 L 110 136 L 132 152 L 70 152 Z"
          className="fill-accent"
          strokeWidth={0}
          opacity={0.55}
        />
      ) : null}
    </>
  );
}

/** Opportunity: a door opening onto light. The brand's lead image. */
export function OpenDoorArt({ className }: { className?: string }) {
  return (
    <Frame title="A door opening onto light" className={className}>
      <OpenDoorway />
      <Ground />
      <Spark x={124} y={44} />
      <Spark x={132} y={72} s={0.7} />
      <Spark x={92} y={22} s={0.8} />
    </Frame>
  );
}

/** Prize: a trophy waiting through the open door. */
export function PrizeDoorArt({ className }: { className?: string }) {
  return (
    <Frame title="A trophy through an open door" className={className}>
      <OpenDoorway />
      <path
        className="fill-paper"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M70 78 H96 V90 C96 102, 90 108, 83 108 C76 108, 70 102, 70 90 Z"
      />
      <path
        {...INK}
        d="M70 82 C60 82, 60 96, 72 97 M96 82 C106 82, 106 96, 94 97"
      />
      <path {...INK} d="M83 108 V118 M74 122 H92" />
      <Ground />
      <Spark x={124} y={52} />
      <Spark x={112} y={26} s={0.7} />
    </Frame>
  );
}

/** Income: coins rolling out of the doorway. */
export function IncomeDoorArt({ className }: { className?: string }) {
  return (
    <Frame title="Coins rolling out of an open door" className={className}>
      <OpenDoorway />
      {[
        [84, 128],
        [84, 120],
        [84, 112],
      ].map(([cx, cy]) => (
        <ellipse
          key={cy}
          cx={cx}
          cy={cy}
          rx="14"
          ry="5"
          className="fill-paper"
          strokeWidth={3}
        />
      ))}
      <circle cx="122" cy="128" r="8" className="fill-paper" strokeWidth={3} />
      <path {...INK} d="M122 124 V132" />
      <path {...INK} d="M104 116 C110 112, 116 114, 118 118" />
      <Ground />
      <Spark x={126} y={48} />
    </Frame>
  );
}

/** Gigs: a briefcase on the threshold. */
export function GigDoorArt({ className }: { className?: string }) {
  return (
    <Frame title="A briefcase at an open door" className={className}>
      <OpenDoorway />
      <path {...INK} d="M74 104 V98 C74 94, 92 94, 92 98 V104" />
      <rect
        x="64"
        y="104"
        width="38"
        height="28"
        rx="5"
        className="fill-paper"
        strokeWidth={3}
      />
      <path {...INK} d="M64 116 H102" />
      <Ground />
      <Spark x={126} y={50} />
      <Spark x={100} y={22} s={0.7} />
    </Frame>
  );
}

/** Grants: a sprout growing in the light of the doorway. */
export function GrantDoorArt({ className }: { className?: string }) {
  return (
    <Frame title="A sprout growing in an open doorway" className={className}>
      <OpenDoorway />
      <path {...INK} d="M82 132 C82 118, 82 108, 84 96" />
      <path
        className="fill-paper"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M84 104 C92 92, 104 92, 108 96 C102 106, 92 108, 84 104 Z"
      />
      <path
        className="fill-paper"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M83 114 C74 104, 62 104, 58 108 C64 118, 74 120, 83 114 Z"
      />
      <path {...INK} d="M70 132 H96" />
      <Ground />
      <Spark x={124} y={46} />
    </Frame>
  );
}

/** Agents: a small helper peeking round the door, ready to work. */
export function AgentDoorArt({ className }: { className?: string }) {
  return (
    <Frame title="A small agent peeking through a door" className={className}>
      <OpenDoorway />
      <rect
        x="70"
        y="84"
        width="34"
        height="28"
        rx="9"
        className="fill-paper"
        strokeWidth={3}
      />
      <circle cx="81" cy="98" r="3" className="fill-ink" strokeWidth={0} />
      <circle cx="93" cy="98" r="3" className="fill-ink" strokeWidth={0} />
      <path {...INK} d="M87 84 V76" />
      <circle cx="87" cy="73" r="3" className="fill-accent" strokeWidth={2.5} />
      <path {...INK} d="M74 112 V130 M100 112 V130" />
      <Ground />
      <Spark x={124} y={50} />
      <Spark x={118} y={24} s={0.7} />
    </Frame>
  );
}

/** Choice: three doors, which one? */
export function ChoiceDoorsArt({ className }: { className?: string }) {
  return (
    <Frame title="Three closed doors with question marks" className={className}>
      {[16, 60, 104].map((x, i) => (
        <g key={x}>
          <path
            d={arch(x, 62, 40, 74)}
            className={i === 1 ? "fill-door" : "fill-paper"}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <text
            x={x + 20}
            y={108}
            textAnchor="middle"
            className={cn(
              "text-2xl font-bold",
              i === 1 ? "fill-paper" : "fill-ink",
            )}
            strokeWidth={0}
          >
            ?
          </text>
        </g>
      ))}
      <Ground />
      <Spark x={80} y={40} s={0.8} />
    </Frame>
  );
}

/** Stuck: a shut door, a padlock and notes piling up. */
export function StuckDoorArt({ className }: { className?: string }) {
  return (
    <Frame
      title="A closed, padlocked door covered in notes"
      className={className}
    >
      <path
        d={arch(54, 34, 56, 102)}
        className="fill-door"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <path {...INK} d="M76 92 V86 C76 78, 88 78, 88 86 V92" />
      <rect
        x="72"
        y="92"
        width="20"
        height="16"
        rx="3"
        className="fill-paper"
        strokeWidth={3}
      />
      <rect
        x="26"
        y="60"
        width="24"
        height="22"
        rx="2"
        transform="rotate(-10 38 71)"
        className="fill-accent"
        strokeWidth={3}
      />
      <rect
        x="112"
        y="50"
        width="24"
        height="22"
        rx="2"
        transform="rotate(8 124 61)"
        className="fill-paper"
        strokeWidth={3}
      />
      <rect
        x="116"
        y="96"
        width="22"
        height="20"
        rx="2"
        transform="rotate(-6 127 106)"
        className="fill-accent"
        strokeWidth={3}
      />
      <Ground />
    </Frame>
  );
}

/** Action: the key that opens it. */
export function KeyArt({ className }: { className?: string }) {
  return (
    <Frame title="A key" className={className}>
      <circle cx="56" cy="78" r="22" className="fill-door" strokeWidth={3} />
      <circle cx="56" cy="78" r="8" className="fill-paper" strokeWidth={3} />
      <path {...INK} d="M78 78 H128 M112 78 V92 M124 78 V88" />
      <Spark x={120} y={50} />
      <Spark x={34} y={42} s={0.7} />
    </Frame>
  );
}

/** Seeing someone's win: a phone with a rising post, through the open door. */
export function SeeWinDoorArt({ className }: { className?: string }) {
  return (
    <Frame
      title="A phone showing someone's win, through an open door"
      className={className}
    >
      <OpenDoorway />
      <rect
        x="66"
        y="66"
        width="34"
        height="58"
        rx="6"
        className="fill-paper"
        strokeWidth={3}
      />
      <path {...INK} d="M72 108 L 80 98 L 86 104 L 94 88" />
      <path {...INK} d="M88 88 H94 V94" />
      <path {...INK} d="M76 76 H90" />
      <path
        className="fill-highlight"
        strokeWidth={2.5}
        strokeLinejoin="round"
        d="M120 58 C116 52, 108 56, 112 62 L120 70 L128 62 C132 56, 124 52, 120 58 Z"
      />
      <Ground />
      <Spark x={126} y={92} s={0.7} />
    </Frame>
  );
}

/** Asking: questions piling up in speech bubbles in front of a door. */
export function QuestionsArt({ className }: { className?: string }) {
  return (
    <Frame title="Speech bubbles full of questions" className={className}>
      <path
        d={arch(62, 48, 44, 88)}
        className="fill-door"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {[
        { x: 18, y: 30, w: 44, tail: "M32 58 L 30 68 L 42 58" },
        { x: 92, y: 18, w: 48, tail: "M110 46 L 108 56 L 120 46" },
        { x: 100, y: 74, w: 42, tail: "M114 102 L 112 112 L 124 102" },
      ].map((b, i) => (
        <g key={b.x}>
          <rect
            x={b.x}
            y={b.y}
            width={b.w}
            height="28"
            rx="12"
            className={i === 1 ? "fill-accent" : "fill-paper"}
            strokeWidth={3}
          />
          <path
            d={b.tail}
            className={i === 1 ? "fill-accent" : "fill-paper"}
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <text
            x={b.x + b.w / 2}
            y={b.y + 21}
            textAnchor="middle"
            className="fill-ink text-lg font-bold"
            strokeWidth={0}
          >
            ?
          </text>
        </g>
      ))}
      <Ground />
    </Frame>
  );
}

/** Playbooks: an open book in the light of the doorway. */
export function PlaybookDoorArt({ className }: { className?: string }) {
  return (
    <Frame title="An open book in an open doorway" className={className}>
      <OpenDoorway />
      <path
        className="fill-paper"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M83 98 C74 92, 64 92, 58 95 V124 C64 121, 74 121, 83 127 Z"
      />
      <path
        className="fill-paper"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M83 98 C92 92, 102 92, 108 95 V124 C102 121, 92 121, 83 127 Z"
      />
      <path
        {...INK}
        d="M64 104 C70 102, 75 103, 78 105 M88 105 C92 103, 97 102, 102 104"
      />
      <path {...INK} d="M64 112 C70 110, 75 111, 78 113" />
      <Ground />
      <Spark x={124} y={50} />
      <Spark x={110} y={26} s={0.7} />
    </Frame>
  );
}

/** Human experts: a person stepping through the door to help. */
export function ExpertDoorArt({ className }: { className?: string }) {
  return (
    <Frame title="A person stepping through an open door" className={className}>
      <OpenDoorway />
      <circle cx="84" cy="76" r="11" className="fill-paper" strokeWidth={3} />
      <path
        className="fill-paper"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M64 132 C64 106, 72 94, 84 94 C96 94, 104 106, 104 132 Z"
      />
      <path {...INK} d="M104 110 L 118 98" />
      <path
        className="fill-highlight"
        strokeWidth={2.5}
        strokeLinejoin="round"
        d="M122 84 L 125 91 L 132 92 L 127 97 L 128 104 L 122 100 L 116 104 L 117 97 L 112 92 L 119 91 Z"
      />
      <Ground />
    </Frame>
  );
}

// ---------- Beyond the door: the rest of the Openapp world ----------
// Same recipe (ink, door blue, pink, paper, ground, sparkles), varied subjects.

/** Someone's win on social: a post with a rising chart, a heart and a coin. */
export function PostWinArt({ className }: { className?: string }) {
  return (
    <Frame
      title="A social post showing someone's earnings going up"
      className={className}
    >
      <rect
        x="40"
        y="22"
        width="70"
        height="112"
        rx="12"
        className="fill-paper"
        strokeWidth={3}
      />
      <circle cx="56" cy="40" r="7" className="fill-accent" strokeWidth={2.5} />
      <path {...INK} d="M68 37 H96 M68 45 H86" />
      <rect
        x="50"
        y="58"
        width="50"
        height="44"
        rx="6"
        className="fill-accent"
        strokeWidth={2.5}
      />
      <path {...INK} d="M56 94 L 68 82 L 76 88 L 92 68" />
      <path {...INK} d="M85 68 H92 V75" />
      <path {...INK} d="M52 114 H70" />
      <path
        className="fill-highlight"
        strokeWidth={2.5}
        strokeLinejoin="round"
        d="M88 110 C85 105, 78 108, 82 114 L88 120 L94 114 C98 108, 91 105, 88 110 Z"
      />
      <circle cx="128" cy="58" r="12" className="fill-door" strokeWidth={3} />
      <path
        className="stroke-paper"
        fill="none"
        strokeWidth={2.5}
        strokeLinecap="round"
        d="M128 52 V64 M124 55 C124 52, 132 52, 132 55 C132 58, 124 58, 124 61 C124 64, 132 64, 132 61"
      />
      <Spark x={22} y={70} s={0.8} />
      <Spark x={134} y={98} s={0.7} />
    </Frame>
  );
}

/** Asking AI: a chat window where the questions keep multiplying. */
export function ChatQuestionsArt({ className }: { className?: string }) {
  return (
    <Frame
      title="A chat window filling up with questions"
      className={className}
    >
      <rect
        x="22"
        y="24"
        width="116"
        height="104"
        rx="12"
        className="fill-paper"
        strokeWidth={3}
      />
      <path {...INK} d="M22 42 H138" />
      <circle
        cx="33"
        cy="33"
        r="2.5"
        className="fill-highlight"
        strokeWidth={0}
      />
      <circle cx="42" cy="33" r="2.5" className="fill-accent" strokeWidth={0} />
      <circle cx="51" cy="33" r="2.5" className="fill-door" strokeWidth={0} />
      {[
        { x: 32, y: 52, w: 52, fill: "fill-accent" },
        { x: 74, y: 74, w: 54, fill: "fill-door" },
        { x: 32, y: 96, w: 60, fill: "fill-accent" },
      ].map((b) => (
        <g key={b.y}>
          <rect
            x={b.x}
            y={b.y}
            width={b.w}
            height="18"
            rx="9"
            className={b.fill}
            strokeWidth={2.5}
          />
          <text
            x={b.x + b.w / 2}
            y={b.y + 14}
            textAnchor="middle"
            className={cn(
              "text-sm font-bold",
              b.fill === "fill-door" ? "fill-paper" : "fill-ink",
            )}
            strokeWidth={0}
          >
            ? ? ?
          </text>
        </g>
      ))}
      <Spark x={144} y={18} s={0.8} />
    </Frame>
  );
}

/** Stalling: browser tabs piling up and a line that goes nowhere. */
export function TangledTabsArt({ className }: { className?: string }) {
  return (
    <Frame
      title="Browser tabs piling up and a tangled line"
      className={className}
    >
      <rect
        x="44"
        y="26"
        width="92"
        height="70"
        rx="10"
        className="fill-accent"
        strokeWidth={3}
      />
      <rect
        x="34"
        y="36"
        width="92"
        height="70"
        rx="10"
        className="fill-paper"
        strokeWidth={3}
      />
      <rect
        x="24"
        y="46"
        width="92"
        height="70"
        rx="10"
        className="fill-paper"
        strokeWidth={3}
      />
      <path {...INK} d="M24 62 H116" />
      <path
        {...INK}
        className="stroke-door"
        d="M36 98 C 46 74, 62 112, 70 88 C 76 70, 58 72, 66 92 C 74 112, 92 76, 100 96"
      />
      <path {...INK} d="M108 132 C 120 128, 132 132, 146 130" />
      <path {...INK} d="M30 132 C 44 129, 60 133, 92 131" />
    </Frame>
  );
}

/** Opportunities: a magnifier finding the one card that fits. */
export function FindFitArt({ className }: { className?: string }) {
  return (
    <Frame
      title="A magnifying glass finding the card that fits"
      className={className}
    >
      {[
        { x: 20, y: 30, r: -6 },
        { x: 56, y: 22, r: 0 },
        { x: 92, y: 30, r: 6 },
      ].map((c, i) => (
        <rect
          key={c.x}
          x={c.x}
          y={c.y}
          width="46"
          height="60"
          rx="8"
          transform={`rotate(${c.r} ${c.x + 23} ${c.y + 30})`}
          className={i === 1 ? "fill-accent" : "fill-paper"}
          strokeWidth={3}
        />
      ))}
      <path {...INK} d="M68 46 L 75 53 L 88 38" />
      <circle cx="88" cy="96" r="22" className="fill-paper" strokeWidth={3} />
      <path
        {...INK}
        className="stroke-door"
        d="M104 112 L 124 132"
        strokeWidth={6}
      />
      <path
        className="fill-highlight"
        strokeWidth={2.5}
        strokeLinejoin="round"
        d="M88 86 L 91 93 L 98 94 L 93 99 L 94 106 L 88 102 L 82 106 L 83 99 L 78 94 L 85 93 Z"
      />
      <Spark x={136} y={70} s={0.8} />
    </Frame>
  );
}

/** Playbooks: an open book with a checklist that already worked. */
export function PlaybookArt({ className }: { className?: string }) {
  return (
    <Frame title="An open playbook with a checklist" className={className}>
      <path
        className="fill-paper"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M80 42 C64 32, 40 32, 22 38 V122 C40 116, 64 116, 80 126 Z"
      />
      <path
        className="fill-accent"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M80 42 C96 32, 120 32, 138 38 V122 C120 116, 96 116, 80 126 Z"
      />
      {[56, 76, 96].map((y) => (
        <g key={y}>
          <path
            {...INK}
            d={`M32 ${y} L 37 ${y + 5} L 46 ${y - 5}`}
            className="stroke-door"
          />
          <path {...INK} d={`M52 ${y} H70`} />
        </g>
      ))}
      <path {...INK} d="M92 56 H126 M92 70 H120 M92 84 H126 M92 98 H112" />
      <Spark x={146} y={24} s={0.8} />
    </Frame>
  );
}

function Bot({ x, y, accent }: { x: number; y: number; accent: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path {...INK} d="M0 -26 V-34" />
      <circle cx="0" cy="-37" r="3.5" className={accent} strokeWidth={2.5} />
      <rect
        x="-16"
        y="-26"
        width="32"
        height="26"
        rx="9"
        className="fill-paper"
        strokeWidth={3}
      />
      <circle cx="-6" cy="-13" r="2.8" className="fill-ink" strokeWidth={0} />
      <circle cx="6" cy="-13" r="2.8" className="fill-ink" strokeWidth={0} />
      <rect
        x="-12"
        y="2"
        width="24"
        height="20"
        rx="6"
        className={accent}
        strokeWidth={3}
      />
    </g>
  );
}

/** AI agents: a small team, each with its own job, linked up. */
export function AgentTeamArt({ className }: { className?: string }) {
  return (
    <Frame
      title="A team of three small AI agents working together"
      className={className}
    >
      <path {...INK} strokeDasharray="4 6" d="M48 74 C 64 60, 96 60, 112 74" />
      <Bot x={36} y={104} accent="fill-accent" />
      <Bot x={80} y={88} accent="fill-door" />
      <Bot x={124} y={104} accent="fill-accent" />
      <Ground />
      <Spark x={80} y={26} />
    </Frame>
  );
}

/** Human experts: two people, a high five over shared work. */
export function PeopleTogetherArt({ className }: { className?: string }) {
  return (
    <Frame
      title="Two people high-fiving over shared work"
      className={className}
    >
      <circle cx="46" cy="56" r="13" className="fill-paper" strokeWidth={3} />
      <path
        className="fill-accent"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M22 132 C22 100, 32 82, 46 82 C58 82, 66 94, 68 110 L 70 132 Z"
      />
      <circle cx="114" cy="56" r="13" className="fill-paper" strokeWidth={3} />
      <path
        className="fill-door"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M138 132 C138 100, 128 82, 114 82 C102 82, 94 94, 92 110 L 90 132 Z"
      />
      <path
        {...INK}
        className="stroke-highlight"
        d="M62 92 L 76 54 M98 92 L 84 54"
      />
      <circle
        cx="80"
        cy="48"
        r="6"
        className="fill-highlight"
        strokeWidth={2.5}
      />
      <Spark x={80} y={26} />
      <Spark x={60} y={34} s={0.6} />
      <Spark x={100} y={34} s={0.6} />
      <Ground />
    </Frame>
  );
}

/** Scout: binoculars, looking far ahead. */
export function ScoutArt({ className }: { className?: string }) {
  return (
    <Frame title="Binoculars" className={className}>
      <rect
        x="40"
        y="58"
        width="32"
        height="48"
        rx="12"
        className="fill-door"
        strokeWidth={3}
      />
      <rect
        x="88"
        y="58"
        width="32"
        height="48"
        rx="12"
        className="fill-door"
        strokeWidth={3}
      />
      <rect
        x="68"
        y="66"
        width="24"
        height="18"
        rx="5"
        className="fill-paper"
        strokeWidth={3}
      />
      <circle cx="56" cy="104" r="14" className="fill-accent" strokeWidth={3} />
      <circle
        cx="104"
        cy="104"
        r="14"
        className="fill-accent"
        strokeWidth={3}
      />
      <Spark x={56} y={30} s={0.8} />
      <Spark x={104} y={30} s={0.8} />
    </Frame>
  );
}

/** Planner: a clipboard with a to-do list. */
export function PlannerArt({ className }: { className?: string }) {
  return (
    <Frame title="A clipboard with a to-do list" className={className}>
      <rect
        x="40"
        y="30"
        width="80"
        height="104"
        rx="10"
        className="fill-paper"
        strokeWidth={3}
      />
      <rect
        x="62"
        y="22"
        width="36"
        height="16"
        rx="6"
        className="fill-door"
        strokeWidth={3}
      />
      {[58, 80, 102].map((y, i) => (
        <g key={y}>
          <rect
            x="52"
            y={y - 7}
            width="14"
            height="14"
            rx="4"
            className={i < 2 ? "fill-accent" : "fill-paper"}
            strokeWidth={2.5}
          />
          {i < 2 ? (
            <path {...INK} d={`M55 ${y} L 58 ${y + 3} L 64 ${y - 4}`} />
          ) : null}
          <path {...INK} d={`M74 ${y} H${i === 2 ? 96 : 108}`} />
        </g>
      ))}
    </Frame>
  );
}

/** Ideator: a lightbulb with an idea switching on. */
export function IdeaArt({ className }: { className?: string }) {
  return (
    <Frame title="A lightbulb switching on" className={className}>
      <path
        className="fill-accent"
        strokeWidth={3}
        strokeLinejoin="round"
        d="M80 30 C58 30, 46 46, 46 62 C46 76, 56 84, 62 94 V104 H98 V94 C104 84, 114 76, 114 62 C114 46, 102 30, 80 30 Z"
      />
      <rect
        x="64"
        y="104"
        width="32"
        height="18"
        rx="5"
        className="fill-door"
        strokeWidth={3}
      />
      <path {...INK} d="M72 132 H88" />
      <path {...INK} d="M70 72 C74 64, 86 64, 90 72" />
      <path
        {...INK}
        className="stroke-current"
        d="M80 10 V18 M32 62 H24 M136 62 H128 M46 28 L 40 22 M114 28 L 120 22"
      />
    </Frame>
  );
}

/** Creator: a pencil drawing the first line. */
export function CreatorArt({ className }: { className?: string }) {
  return (
    <Frame title="A pencil drawing a line on paper" className={className}>
      <rect
        x="22"
        y="34"
        width="96"
        height="96"
        rx="10"
        className="fill-paper"
        strokeWidth={3}
      />
      <path
        {...INK}
        className="stroke-highlight"
        d="M36 106 C 48 82, 60 116, 72 92 S 92 80, 96 88"
      />
      <g transform="rotate(40 112 70)">
        <rect
          x="102"
          y="24"
          width="20"
          height="72"
          rx="4"
          className="fill-door"
          strokeWidth={3}
        />
        <path
          className="fill-accent"
          strokeWidth={3}
          strokeLinejoin="round"
          d="M102 96 L 112 116 L 122 96 Z"
        />
        <rect
          x="102"
          y="18"
          width="20"
          height="10"
          rx="3"
          className="fill-accent"
          strokeWidth={3}
        />
      </g>
    </Frame>
  );
}

/** Checker: a magnifier with a tick, before anything reaches you. */
export function CheckerArt({ className }: { className?: string }) {
  return (
    <Frame title="A magnifying glass over a ticked page" className={className}>
      <rect
        x="28"
        y="24"
        width="76"
        height="98"
        rx="10"
        className="fill-paper"
        strokeWidth={3}
      />
      <path {...INK} d="M42 44 H90 M42 58 H82 M42 72 H88" />
      <circle cx="96" cy="92" r="24" className="fill-accent" strokeWidth={3} />
      <path
        {...INK}
        className="stroke-door"
        strokeWidth={4}
        d="M85 92 L 93 100 L 108 84"
      />
      <path
        {...INK}
        strokeWidth={6}
        className="stroke-door"
        d="M114 110 L 134 130"
      />
    </Frame>
  );
}

/** The whole set, for the brand page and pickers. */
export const DOOR_ART = [
  {
    id: "open",
    name: "Open door",
    use: "Opportunity, hero, empty states",
    Art: OpenDoorArt,
  },
  {
    id: "prize",
    name: "Prize",
    use: "Competitions and hackathons",
    Art: PrizeDoorArt,
  },
  {
    id: "income",
    name: "Income",
    use: "Earning streams, payouts",
    Art: IncomeDoorArt,
  },
  { id: "gig", name: "Gig", use: "Get hired, paid work", Art: GigDoorArt },
  { id: "grant", name: "Grant", use: "Grants and credits", Art: GrantDoorArt },
  {
    id: "agent",
    name: "Agent",
    use: "AI agents, automation",
    Art: AgentDoorArt,
  },
  {
    id: "choice",
    name: "Choice",
    use: "Deciding, too many options",
    Art: ChoiceDoorsArt,
  },
  {
    id: "stuck",
    name: "Stuck",
    use: "Blocked, the problem",
    Art: StuckDoorArt,
  },
  { id: "key", name: "Key", use: "Action, access, connect", Art: KeyArt },
  {
    id: "see-win",
    name: "Someone's win",
    use: "Seeing others earn, social proof",
    Art: SeeWinDoorArt,
  },
  {
    id: "questions",
    name: "Questions",
    use: "Asking AI tools, confusion",
    Art: QuestionsArt,
  },
  {
    id: "playbook",
    name: "Playbook",
    use: "Playbooks, what worked",
    Art: PlaybookDoorArt,
  },
  {
    id: "expert",
    name: "Expert",
    use: "Human experts, hiring people",
    Art: ExpertDoorArt,
  },
  {
    id: "post-win",
    name: "Someone's post",
    use: "Wins shared on social",
    Art: PostWinArt,
  },
  {
    id: "chat",
    name: "Asking AI",
    use: "Questions, chats with AI tools",
    Art: ChatQuestionsArt,
  },
  {
    id: "tabs",
    name: "Too many tabs",
    use: "Stuck, scattered tools",
    Art: TangledTabsArt,
  },
  {
    id: "find",
    name: "Find the fit",
    use: "Opportunities checked against you",
    Art: FindFitArt,
  },
  {
    id: "playbook-book",
    name: "Playbook",
    use: "What worked, step by step",
    Art: PlaybookArt,
  },
  {
    id: "team",
    name: "Agent team",
    use: "AI agents working together",
    Art: AgentTeamArt,
  },
  {
    id: "people",
    name: "People together",
    use: "Human experts, collaboration",
    Art: PeopleTogetherArt,
  },
  { id: "scout", name: "Scout", use: "The Scout agent", Art: ScoutArt },
  { id: "planner", name: "Planner", use: "The Planner agent", Art: PlannerArt },
  { id: "idea", name: "Ideator", use: "The Ideator agent", Art: IdeaArt },
  { id: "creator", name: "Creator", use: "The Creator agent", Art: CreatorArt },
  { id: "checker", name: "Checker", use: "The Checker agent", Art: CheckerArt },
] as const;
