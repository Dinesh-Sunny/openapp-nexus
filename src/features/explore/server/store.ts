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

// The data files ship with the deploy and never change while it runs, so each
// file is read and checked once per server instance, not on every request.
const memo = new Map<string, Promise<unknown>>();
function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (process.env.NODE_ENV !== "production") return load();
  let hit = memo.get(key) as Promise<T> | undefined;
  if (!hit) {
    hit = load();
    memo.set(key, hit);
    hit.catch(() => memo.delete(key));
  }
  return hit;
}

export function loadTrends(
  dataDir: string = EXPLORE_DATA_DIR,
): Promise<TrendRecord[]> {
  return once(`trends:${dataDir}`, () => readTrends(dataDir));
}

async function readTrends(dataDir: string): Promise<TrendRecord[]> {
  const items = trendRecordSchema
    .array()
    .parse(await readJson("trends.json", dataDir));
  return items;
}

export function loadWinPosts(
  dataDir: string = EXPLORE_DATA_DIR,
): Promise<WinPostRecord[]> {
  return once(`wins:${dataDir}`, () => readWinPosts(dataDir));
}

async function readWinPosts(dataDir: string): Promise<WinPostRecord[]> {
  const items = winPostRecordSchema
    .array()
    .parse(await readJson("win-posts.json", dataDir));
  return items;
}

export function loadOpportunities(
  dataDir: string = EXPLORE_DATA_DIR,
): Promise<OpportunityRecord[]> {
  return once(`opps:${dataDir}`, () => readOpportunities(dataDir));
}

async function readOpportunities(
  dataDir: string,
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
