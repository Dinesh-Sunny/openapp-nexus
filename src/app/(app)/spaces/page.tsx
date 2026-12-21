import { createDb } from "@/db/index";
import {
  cookieOwner,
  getCurrentSpaceFromCookies,
  listSpaces,
} from "@/features/spaces";
import { SpacesBoard } from "@/features/spaces/client";

export default async function Page() {
  const db = createDb();
  const [spaces, current] = await Promise.all([
    cookieOwner().then((owner) => listSpaces(db, owner)),
    getCurrentSpaceFromCookies(db),
  ]);
  return <SpacesBoard spaces={spaces} currentSpaceId={current?.id ?? null} />;
}
