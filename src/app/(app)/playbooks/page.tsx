import { Suspense } from "react";
import { PlaybooksExplorer } from "@/features/playbooks/client";
import { getCurrentSpaceName } from "@/features/spaces";

export default async function Page() {
  const spaceName = await getCurrentSpaceName();
  return (
    <Suspense fallback={null}>
      <PlaybooksExplorer spaceName={spaceName} />
    </Suspense>
  );
}
