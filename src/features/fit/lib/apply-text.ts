"use client";

// Save the person's own words into their fit: read them into facts and rules,
// merge with what is there, save. Used by the main agent's update_fit button.
import { client } from "@/lib/api/client";
import { mergeRead } from "./merge.ts";
import { currentFitProfile, saveFitProfile } from "./use-fit-profile.ts";

export async function applyFitText(
  text: string,
): Promise<{ ok: true; changes: string[] } | { ok: false; error: string }> {
  const { data, error } = await client.POST("/fit-profile/read", {
    body: { text },
  });
  if (error || !data)
    return { ok: false, error: "We could not read that. Try again." };
  const merged = mergeRead(currentFitProfile(), data, text);
  if (merged.changes.length === 0)
    return { ok: false, error: "Nothing new to save from that." };
  const saved = await saveFitProfile(merged.profile);
  return saved
    ? { ok: true, changes: merged.changes }
    : { ok: false, error: "We could not save that. Try again." };
}
