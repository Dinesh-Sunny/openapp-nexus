import { createDb } from "@/db/index";
import { getCurrentSpaceFromCookies, listSpaces } from "@/features/spaces";
import { SpacesBoard } from "@/features/spaces/client";

export default async function Page() {
  const db = createDb();
  const [spaces, current] = await Promise.all([
    listSpaces(db),
    getCurrentSpaceFromCookies(db),
  ]);
  return <SpacesBoard spaces={spaces} currentSpaceId={current?.id ?? null} />;
}
