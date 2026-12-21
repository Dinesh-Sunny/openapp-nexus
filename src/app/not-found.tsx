import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Page not found - Openapp" };

// One friendly 404 for every unknown URL, in and out of the app.
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
      <Image
        priority
        src="/brand/openapp-logo-crisp.svg"
        alt="Openapp"
        width={176}
        height={51}
        className="dark:hidden"
      />
      <Image
        priority
        src="/brand/openapp-logo-dark-crisp.svg"
        alt="Openapp"
        width={176}
        height={51}
        className="hidden dark:block"
      />
      <p className="font-mono text-xs text-muted-foreground">404</p>
      <h1 className="text-2xl font-semibold text-balance">
        This door doesn't open anywhere
      </h1>
      <p className="text-sm text-muted-foreground">
        The page may have moved, or the link has a typo.
      </p>
      <div className="flex gap-2">
        <Button render={<Link href="/" />}>Go home</Button>
        <Button variant="outline" render={<Link href="/trends" />}>
          Explore
        </Button>
      </div>
    </main>
  );
}
