import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

// Board 1.0 top nav: plain links for now; mobile keeps logo, Sign in, Start free.
const NAV_LINKS = [
  { label: "For businesses", href: "#for-businesses" },
  { label: "Earn with Openapp", href: "#earn-with-openapp" },
  { label: "Playbooks", href: "#playbooks" },
  { label: "Pricing", href: "#pricing" },
] as const;

export function PublicNav() {
  return (
    <header className="border-b border-border bg-background">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="Openapp home"
          className="inline-flex min-h-11 items-center rounded-lg focus-ring"
        >
          <Image
            src="/brand/openapp-logo.svg"
            alt="Openapp"
            width={706}
            height={204}
            preload
            className="h-10 w-auto sm:h-11"
          />
        </Link>

        <nav
          aria-label="Main"
          className="hidden items-center gap-1 md:flex lg:gap-2"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-foreground motion-colors hover:text-primary focus-ring"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Button
            variant="ghost"
            className="min-h-11 rounded-full px-3 text-sm font-medium"
            nativeButton={false}
            render={<a href="#signin" />}
          >
            Sign in
          </Button>
          <Button
            className="min-h-11 rounded-full px-5 text-sm font-semibold"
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
