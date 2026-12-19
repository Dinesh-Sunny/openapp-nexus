"use client";

// read_link tool types shared by the profile card and the onboarding adapter,
// plus the link finder used to spot a pasted link in a message.
import type { ReadLinkState } from "./stream.ts";

export const READ_LINK_TOOL = "read_link";

export type ReadLinkToolArgs = { url: string };

export type ReadLinkToolResult = {
  url: string;
  phase: ReadLinkState["phase"];
  fields: ReadLinkState["fields"];
  steps: ReadLinkState["steps"];
  error: ReadLinkState["error"];
  saved: ReadLinkState["result"];
};

const URL_PATTERN =
  /(?:https?:\/\/|www\.)[^\s<>"']+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>"']*)?/i;

/** Finds the first link in a message and normalises it to an http(s) URL. */
export function findLink(text: string): string | null {
  const match = URL_PATTERN.exec(text);
  if (!match) return null;
  const raw = match[0].replace(/[.,;:!?)\]]+$/, "");
  if (!raw) return null;
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}
