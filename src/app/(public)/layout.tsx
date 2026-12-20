import type { ReactNode } from "react";
import { PublicNav } from "@/features/home";

// Public pages inherit the root layout (html/body, fonts, globals.css) and add
// only the marketing nav, with no app shell. `.brand` applies the Openapp brand
// palette (light, blue primary) from globals.css.
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="brand flex min-h-svh flex-col bg-background text-foreground">
      <PublicNav />
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
