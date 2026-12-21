// Pure Task rules shared by the browser and tests.
import type { Schema } from "../../../lib/api/index.ts";

/** Longest a run can take, plus a margin (matches the server's rule). */
export const STALE_AFTER_MS = 6 * 60_000;

/** A Task left "running" by a run that was cut off. */
export const isStale = (
  t: Pick<Schema<"Task">, "status" | "updatedAt">,
  now = Date.now(),
) => t.status === "running" && now - Date.parse(t.updatedAt) > STALE_AFTER_MS;

/** Agent Tasks the runner may start: approved and not done yet. */
export const runnable = (
  t: Pick<Schema<"Task">, "assignee" | "status"> & { updatedAt?: string },
) =>
  t.assignee.type !== "owner" &&
  (t.status === "queued" ||
    t.status === "failed" ||
    (t.updatedAt !== undefined &&
      isStale({ status: t.status, updatedAt: t.updatedAt })));
