"use client";

// Creates the Goal's Workroom store once per Goal and loads it when the fit
// profile is ready. Read it with useWorkroom(selector) anywhere inside.
import { createContext, useContext, useEffect, useState } from "react";
import { useStore } from "zustand";
import { useFitProfile } from "@/features/fit/client";
import {
  createWorkroomStore,
  type WorkroomState,
  type WorkroomStore,
} from "../lib/store.ts";

const StoreContext = createContext<WorkroomStore | null>(null);

// One store per Goal for the whole visit, so going back to a Goal shows its
// Workroom at once instead of loading it (and its skeleton) again.
const stores = new Map<string, WorkroomStore>();
function storeFor(goalId: string): WorkroomStore {
  let store = stores.get(goalId);
  if (!store) {
    store = createWorkroomStore(goalId);
    stores.set(goalId, store);
  }
  return store;
}

export function WorkroomProvider({
  goalId,
  children,
}: {
  goalId: string;
  children: React.ReactNode;
}) {
  const [store] = useState(() => storeFor(goalId));
  const { phase, profile } = useFitProfile();
  useEffect(() => {
    void store.persist.rehydrate();
  }, [store]);
  useEffect(() => {
    if (phase !== "loading") void store.getState().load(profile.facts);
  }, [store, phase, profile.facts]);
  return (
    <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
  );
}

/** The store itself, for code outside React render (the agent adapter). */
export function useWorkroomStore(): WorkroomStore | null {
  return useContext(StoreContext);
}

export function useWorkroom<T>(selector: (state: WorkroomState) => T): T {
  const store = useContext(StoreContext);
  if (!store)
    throw new Error("useWorkroom must be used inside WorkroomProvider");
  return useStore(store, selector);
}
