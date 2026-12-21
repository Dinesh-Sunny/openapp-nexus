// Section 3: the solution (hackathon script, "Introducing OpenApp"). One
// promise, then the four things Openapp brings into one place, then the path
// Two scribbles mark the key words, like the problem section.
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Doodle } from "@/components/brand/doodles";
import {
  AgentTeamArt,
  FindFitArt,
  PeopleTogetherArt,
  PlaybookArt,
} from "@/components/brand/door-illustrations";

const PILLARS = [
  {
    Art: FindFitArt,
    title: "Opportunities",
    body: "Competitions, grants, gigs and earning streams, checked against you.",
  },
  {
    Art: PlaybookArt,
    title: "Playbooks",
    body: "What worked for others, ready to adapt to your goal.",
  },
  {
    Art: AgentTeamArt,
    title: "AI agents",
    body: "A team with roles, skills and tools, running on the models you choose.",
  },
  {
    Art: PeopleTogetherArt,
    title: "Human experts",
    body: "Bring in a real person for the parts AI shouldn't do. They get paid.",
  },
] as const;

export function SolutionSection() {
  return (
    <section
      id="solution"
      aria-labelledby="solution-title"
      className="brand-dark bg-background py-16 text-foreground sm:py-20"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
          <h2
            id="solution-title"
            className="text-5xl leading-none font-bold tracking-tighter sm:text-7xl"
          >
            From inspiration <span className="text-primary">to action.</span>
          </h2>
          <p className="max-w-2xl text-lg leading-relaxed text-balance text-muted-foreground sm:text-xl">
            Openapp brings opportunities, playbooks, AI agents and human experts
            into <Doodle kind="scribble">one place</Doodle>. Less time juggling
            tools, more time building something real. The intelligence supports
            you.{" "}
            <Doodle kind="scribble" step={1}>
              The direction is yours.
            </Doodle>
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map(({ Art, title, body }) => (
            <li
              key={title}
              className="flex flex-col items-center gap-6 bg-background p-8 text-center"
            >
              <Art className="size-32" />
              <span className="flex flex-col gap-2">
                <span className="text-xl font-bold tracking-tight">
                  {title}
                </span>
                <span className="text-sm leading-relaxed text-muted-foreground">
                  {body}
                </span>
              </span>
            </li>
          ))}
        </ul>

        <div className="flex justify-center">
          <Link
            href="/studio"
            className="motion-colors focus-ring inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground hover:opacity-90"
          >
            Start with your idea
            <ArrowRightIcon className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
