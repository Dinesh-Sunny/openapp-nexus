// Section 2: the problem, told as a story in three beats (from the hackathon
// script): you see it, you ask, you stall. It ends on the one line that names
// the real problem: the gap between wanting to start and knowing how.
import { AppLogo } from "@/components/brand/AppLogo";
import { Doodle } from "@/components/brand/doodles";
import {
  ChatQuestionsArt,
  PostWinArt,
  TangledTabsArt,
} from "@/components/brand/door-illustrations";

const QUESTIONS = [
  "Where do I begin?",
  "Which opportunity is right for me?",
  "What actually works?",
  "How do I turn all these answers into something real?",
] as const;

/** The step number in the door shape of the Openapp logo (an arch). */
export function ArchNumber({
  n,
  size = "md",
}: {
  n: number;
  size?: "sm" | "md";
}) {
  return (
    <span
      aria-hidden
      className={`flex items-end justify-center rounded-t-full rounded-b-md bg-accent font-bold tracking-tighter text-accent-foreground tabular-nums ${
        size === "sm" ? "h-12 w-10 pb-1.5 text-lg" : "h-16 w-13 pb-2 text-2xl"
      }`}
    >
      {String(n).padStart(2, "0")}
    </span>
  );
}

function Beat({
  n,
  title,
  art,
  children,
}: {
  n: number;
  title: string;
  art: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <li className="flex flex-col items-center gap-5 text-center">
      {art}
      <h3 className="text-2xl font-bold tracking-tight">
        <span className="sr-only">Step {n}: </span>
        {title}
      </h3>
      {children}
    </li>
  );
}

export function ProblemSection() {
  return (
    <section
      id="problem"
      aria-labelledby="problem-title"
      className="bg-background py-16 sm:py-20"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
          <h2
            id="problem-title"
            className="text-5xl leading-none font-bold tracking-tighter sm:text-7xl"
          >
            “Could I do that too?”
          </h2>
          <p className="max-w-2xl text-lg leading-relaxed text-balance text-muted-foreground sm:text-xl">
            Every day, people share{" "}
            <Doodle kind="scribble">what they built</Doodle>, what they{" "}
            <Doodle kind="scribble" step={1}>
              earned
            </Doodle>{" "}
            and the new ways they make money with AI. And somewhere in the back
            of your mind, the question starts.
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-14 lg:grid-cols-3 lg:gap-10">
          <Beat
            n={1}
            title="You see it."
            art={<PostWinArt className="size-40" />}
          >
            <p className="leading-relaxed text-muted-foreground">
              A creator posts their earnings. A team wins a hackathon. A
              business finds a new way to grow. You have the desire, maybe even
              the idea.
            </p>
          </Beat>
          <Beat
            n={2}
            title="You ask."
            art={<ChatQuestionsArt className="size-40" />}
          >
            <p className="leading-relaxed text-muted-foreground">
              So you open your AI tools and start asking. Then the questions
              multiply.
            </p>
            <div className="flex items-center justify-center gap-2" aria-hidden>
              <AppLogo name="Claude" size="sm" />
              <AppLogo name="Codex" size="sm" />
              <AppLogo name="Gemini" size="sm" />
            </div>
            <ul className="flex flex-col items-center gap-2">
              {QUESTIONS.map((q, i) => (
                <li
                  key={q}
                  className={`w-fit max-w-full rounded-2xl bg-muted px-4 py-2.5 text-sm ${
                    i % 2 ? "translate-x-3" : "-translate-x-3"
                  }`}
                >
                  {q}
                </li>
              ))}
            </ul>
          </Beat>
          <Beat
            n={3}
            title="You stall."
            art={<TangledTabsArt className="size-40" />}
          >
            <p className="leading-relaxed text-muted-foreground">
              You move between tools, collect advice, try one more prompt, and
              still don't know the next step. The tabs pile up. Nothing ships.
            </p>
          </Beat>
        </ol>

        <p className="mx-auto max-w-4xl text-center text-3xl leading-tight font-bold tracking-tight text-balance sm:text-5xl">
          The problem isn't a lack of ambition. It's{" "}
          <span className="text-highlight">the gap</span> between wanting to
          start and knowing how to take action.
        </p>
      </div>
    </section>
  );
}
