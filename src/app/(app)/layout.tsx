import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { getCurrentSpaceName } from "@/features/spaces";
import { modelFor } from "@/lib/ai/models";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const spaceName = await getCurrentSpaceName();
  const profileModel = modelFor("profile");
  return (
    <AppShell spaceName={spaceName} profileModel={profileModel}>
      {children}
    </AppShell>
  );
}
