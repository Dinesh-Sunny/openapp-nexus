import { Suspense } from "react";
import { JobsBoard } from "@/features/providers/client";

export default function Page() {
  return (
    <Suspense>
      <JobsBoard />
    </Suspense>
  );
}
