"use client";

// Last-resort screen when the root layout itself fails. It replaces the whole
// document, so it brings its own <html> and <body>.
import "./globals.css";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground">
        <main className="flex max-w-sm flex-col items-center gap-4 text-center">
          <h1 className="text-xl font-semibold">Openapp hit a snag</h1>
          <p className="text-sm text-muted-foreground">
            Nothing was changed. Try again, or reload the page.
          </p>
          <button
            type="button"
            onClick={reset}
            className="focus-ring min-h-10 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
