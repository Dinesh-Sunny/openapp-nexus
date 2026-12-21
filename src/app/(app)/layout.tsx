import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { createDb } from "@/db/index";
import {
  cookieOwner,
  getCurrentSpaceFromCookies,
  listSpaces,
} from "@/features/spaces";
import { modelFor } from "@/lib/ai/models";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const db = createDb();
  const [current, spaces] = await Promise.all([
    getCurrentSpaceFromCookies(db),
    cookieOwner().then((owner) => listSpaces(db, owner)),
  ]);
  const profileModel = modelFor("profile");
  return (
    <AppShell
      spaceName={current?.name ?? "Your space"}
      currentSpaceId={current?.id ?? null}
      spaces={spaces}
      profileModel={profileModel}
    >
      {children}
    </AppShell>
  );
}
