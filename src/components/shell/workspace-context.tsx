"use client";

import { createContext, useContext } from "react";
import type { Schema } from "@/lib/api/index.ts";

export type WorkspaceInfo = {
  spaceId: string | null;
  spaceName: string;
  profileModel: string;
  spaces: Schema<"Space">[];
};

const WorkspaceContext = createContext<WorkspaceInfo | null>(null);

export function WorkspaceProvider({
  value,
  children,
}: {
  value: WorkspaceInfo;
  children: React.ReactNode;
}) {
  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceInfo {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside AppShell");
  return value;
}
