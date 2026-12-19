import { Suspense } from "react";
import { PlaybooksExplorer } from "@/features/playbooks";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PlaybooksExplorer />
    </Suspense>
  );
}
