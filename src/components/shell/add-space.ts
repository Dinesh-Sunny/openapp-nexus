"use client";

// Link to create a Space that brings the person back to where they were.
import { usePathname } from "next/navigation";

export function addSpaceHref(next: string): string {
  return `/spaces/new?next=${encodeURIComponent(next)}`;
}

export function useAddSpaceHref(): string {
  return addSpaceHref(usePathname());
}
