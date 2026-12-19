import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { getCurrentSpaceName } from "@/features/spaces";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const spaceName = await getCurrentSpaceName();
  return <AppShell spaceName={spaceName}>{children}</AppShell>;
}
