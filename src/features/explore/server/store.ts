// Reads the versioned Explore data files (data/explore/*.json). Round 1 keeps
// data in the repo; swapping to DB tables later touches only this module.
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  type OpportunityRecord,
  opportunityRecordSchema,
  type TrendRecord,
  trendRecordSchema,
  type WinPostRecord,
  winPostRecordSchema,
} from "../schema.ts";
import { withLiveStats } from "../stats.ts";

export const EXPLORE_DATA_DIR = path.join(process.cwd(), "data", "explore");

async function readJson(file: string, dataDir: string): Promise<unknown> {
  const raw = await readFile(path.join(dataDir, file), "utf8");
  return JSON.parse(raw);
}

export async function loadTrends(
  dataDir: string = EXPLORE_DATA_DIR,
): Promise<TrendRecord[]> {
  const items = trendRecordSchema
    .array()
    .parse(await readJson("trends.json", dataDir));
  return items;
}

export async function loadWinPosts(
  dataDir: string = EXPLORE_DATA_DIR,
): Promise<WinPostRecord[]> {
  const items = winPostRecordSchema
    .array()
    .parse(await readJson("win-posts.json", dataDir));
  return items;
}

export async function loadOpportunities(
  dataDir: string = EXPLORE_DATA_DIR,
): Promise<OpportunityRecord[]> {
  const items = opportunityRecordSchema
    .array()
    .parse(await readJson("opportunities.json", dataDir));
  // Earning streams live in their own file (note 134); missing = none yet.
  let streams: OpportunityRecord[] = [];
  try {
    streams = opportunityRecordSchema
      .array()
      .parse(await readJson("streams.json", dataDir));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  return [...items, ...streams];
}

/** Trends with wins, growth and confirmed % recomputed from the posts now. */
export async function loadLiveTrends(
  dataDir: string = EXPLORE_DATA_DIR,
): Promise<TrendRecord[]> {
  const [trends, posts] = await Promise.all([
    loadTrends(dataDir),
    loadWinPosts(dataDir),
  ]);
  return withLiveStats(trends, posts);
}
