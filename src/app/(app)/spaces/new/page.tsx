import { Suspense } from "react";
import { AddSpaceForm } from "@/features/spaces/client";

export default function Page() {
  return (
    <Suspense>
      <AddSpaceForm />
    </Suspense>
  );
}
