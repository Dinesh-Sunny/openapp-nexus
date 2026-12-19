// Client helper: calls contract op selectSpace (sets the httpOnly current-Space
// cookie) and notifies the shell to refresh server-rendered Space data.
import { client } from "@/lib/api/client";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";

export async function selectSpace(spaceId: string): Promise<boolean> {
  const { error } = await client.POST("/spaces/{spaceId}/select", {
    params: { path: { spaceId } },
  });
  if (error) return false;
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(SPACE_CHANGED_EVENT, { detail: { spaceId } }),
    );
  }
  return true;
}
