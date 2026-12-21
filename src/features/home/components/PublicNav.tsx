import Link from "next/link";
import { Button } from "@/components/ui/button";

// Top nav in the openapp.ai style: serif wordmark, DM Mono caps links, one
// square primary button. Mobile keeps the wordmark, Sign in and Start free.
const NAV_LINKS = [
  { label: "Explore", href: "/trends" },
  { label: "Get hired", href: "/get-hired" },
  { label: "For AI tools", href: "/connect" },
  { label: "Pricing", href: "/pricing" },
] as const;

const LABEL = "font-mono text-xs tracking-wider uppercase";

export function PublicNav() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-18 w-full max-w-6xl items-center justify-between gap-4 px-6 lg:px-16">
        <Link
          href="/"
          aria-label="Openapp home"
          className="focus-ring inline-flex min-h-11 items-center font-display text-2xl tracking-tight"
        >
          Openapp
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className={`${LABEL} motion-colors focus-ring inline-flex min-h-11 items-center hover:text-highlight`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/studio"
            className={`${LABEL} motion-colors focus-ring inline-flex min-h-11 items-center px-2 hover:text-highlight`}
          >
            Sign in
          </Link>
          <Button
            className={`${LABEL} h-11 rounded-none px-5`}
            nativeButton={false}
            render={<a href="#start" />}
          >
            Start free
          </Button>
        </div>
      </div>
    </header>
  );
}
