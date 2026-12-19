"use client";

import { createContext, useContext } from "react";

export type WorkspaceInfo = {
  spaceName: string;
  profileModel: string;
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
