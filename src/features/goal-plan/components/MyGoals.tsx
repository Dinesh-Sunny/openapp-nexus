"use client";

import type { Route } from "next";
import Link from "next/link";
// My goals page: every Goal in the current Space, newest focus first.
import { PageHeader } from "@/components/page/PageHeader";
import { useAddSpaceHref } from "@/components/shell/add-space";
import { useWorkspace } from "@/components/shell/workspace-context";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { GoalsList } from "./GoalsList.tsx";

export function MyGoals() {
  const addSpace = useAddSpaceHref();
  const { spaceId } = useWorkspace();
  return (
    <div className="motion-stagger mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-12 @3xl:px-8">
      <PageHeader
        title="My goals"
        description="Each Goal has its own agents, to-do list and deadline."
        actions={
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href="/trends" />}
          >
            Find something to win
          </Button>
        }
      />
      {spaceId ? (
        <GoalsList spaceId={spaceId} title="All goals" />
      ) : (
        <EmptyState
          title="No Space yet"
          description="Goals live inside a Space: your business, app or yourself."
          action={
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href={addSpace as Route} />}
            >
              Add a Space
            </Button>
          }
        />
      )}
    </div>
  );
}
