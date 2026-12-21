import type { Metadata } from "next";
import { Suspense } from "react";
import { CommitSetup } from "@/features/commit-setup/client";

export const metadata: Metadata = {
  title: "Commit · Openapp",
};

export default function Page() {
  return (
    <Suspense>
      <CommitSetup />
    </Suspense>
  );
}
