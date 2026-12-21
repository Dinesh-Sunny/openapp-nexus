import type { ReactNode } from "react";

// Public pages inherit the root layout (html/body, fonts, globals.css) and add
// no app shell; the home hero carries its own top bar. `.brand` applies the Openapp brand
// palette (light, blue primary) from globals.css.
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="brand flex min-h-svh flex-col bg-background text-foreground">
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
