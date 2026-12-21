// Validates data/explore/*.json against the contract shapes and the Explore
// rules (note 132): fetched evidence, short quotes, future deadlines, unique
// URLs, and Trend numbers recomputed from the posts. Run: node scripts/explore/validate.ts
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  candidatesSchema,
  MAX_QUOTE_WORDS,
  type OpportunityRecord,
  opportunityRecordSchema,
  type Taxonomy,
  type TrendRecord,
  taxonomySchema,
  trendRecordSchema,
  type WinPostRecord,
  winPostRecordSchema,
} from "../../src/features/explore/schema.ts";

const DEFAULT_DIR = path.join(process.cwd(), "data", "explore");

export interface ValidationResult {
  ok: boolean;
  errors: string[];
  counts: {
    trends: number;
    winPosts: number;
    opportunities: number;
    candidates: number;
    streams: number;
  };
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function dayOf(iso: string): string {
  return iso.slice(0, 10);
}

function daysBefore(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

async function readJson(file: string, dataDir: string): Promise<unknown> {
  return JSON.parse(await readFile(path.join(dataDir, file), "utf8"));
}

function checkTrend(
  trend: TrendRecord,
  posts: WinPostRecord[],
  taxonomy: Taxonomy,
  nowDay: string,
  errors: string[],
): void {
  const where = `trend ${trend.id}`;
  const own = posts.filter((p) => p.trendId === trend.id);
  if (own.length !== trend.winCount) {
    errors.push(`${where}: winCount ${trend.winCount} != ${own.length} posts`);
  }
  const postIds = new Set(own.map((p) => p.id));
  const last30 = own.filter((p) => dayOf(p.postedAt) > daysBefore(nowDay, 30));
  const prev30 = own.filter((p) => {
    const day = dayOf(p.postedAt);
    return day > daysBefore(nowDay, 60) && day <= daysBefore(nowDay, 30);
  });
  const growth =
    prev30.length === 0
      ? last30.length === 0
        ? 0
        : 100
      : round1(((last30.length - prev30.length) / prev30.length) * 100);
  if (Math.abs(trend.growthPercent - growth) > 0.05) {
    errors.push(
      `${where}: growthPercent ${trend.growthPercent} != computed ${growth}`,
    );
  }
  if (trend.patterns.length < 3) {
    errors.push(`${where}: needs at least 3 patterns`);
  }
  for (const evidence of trend.patternEvidence) {
    if (!trend.patterns.includes(evidence.pattern)) {
      errors.push(
        `${where}: patternEvidence "${evidence.pattern}" is not a pattern`,
      );
    }
    if (evidence.postIds.length < 3) {
      errors.push(
        `${where}: pattern "${evidence.pattern}" backed by fewer than 3 posts`,
      );
    }
    for (const id of evidence.postIds) {
      if (!postIds.has(id)) {
        errors.push(
          `${where}: pattern "${evidence.pattern}" cites unknown post ${id}`,
        );
      }
    }
  }
  for (const pattern of trend.patterns) {
    if (!trend.patternEvidence.some((e) => e.pattern === pattern)) {
      errors.push(`${where}: pattern "${pattern}" has no backing posts`);
    }
  }
  const verified =
    own.length === 0
      ? 0
      : Math.round(
          (own.filter((p) => p.claimSource !== "self_claim").length /
            own.length) *
            100,
        );
  if (trend.verifiedPercent !== verified) {
    errors.push(
      `${where}: verifiedPercent ${trend.verifiedPercent} != computed ${verified}`,
    );
  }
  const statedAtLeast3 = (
    field: "audience" | "format" | "region",
    value: string,
  ) => own.filter((p) => p.attributes[field] === value).length >= 3;
  for (const value of trend.audiences) {
    if (!statedAtLeast3("audience", value)) {
      errors.push(`${where}: audience "${value}" stated by fewer than 3 posts`);
    }
  }
  for (const value of trend.formats) {
    if (!statedAtLeast3("format", value)) {
      errors.push(`${where}: format "${value}" stated by fewer than 3 posts`);
    }
  }
  for (const value of trend.regions) {
    if (!statedAtLeast3("region", value)) {
      errors.push(`${where}: region "${value}" stated by fewer than 3 posts`);
    }
  }
  const groups = taxonomy[trend.outcomeFamily];
  if (!groups?.[trend.category]?.[trend.subcategory]) {
    errors.push(
      `${where}: ${trend.outcomeFamily} > ${trend.category} > ${trend.subcategory} is not in taxonomy.json`,
    );
  }
  const stated = (predicate: (p: WinPostRecord) => boolean) =>
    own.filter(predicate).length >= 3;
  if (
    trend.typicalDays !== undefined &&
    !stated((p) => p.attributes.daysToResult !== undefined)
  ) {
    errors.push(`${where}: typicalDays needs 3 posts stating daysToResult`);
  }
  if (
    trend.typicalCost !== undefined &&
    !stated((p) => p.attributes.cost !== undefined)
  ) {
    errors.push(`${where}: typicalCost needs 3 posts stating cost`);
  }
  if (
    (trend.effort !== undefined || trend.difficulty !== undefined) &&
    !stated(
      (p) =>
        p.attributes.hoursSpent !== undefined ||
        p.attributes.daysToResult !== undefined,
    )
  ) {
    errors.push(
      `${where}: effort and difficulty need 3 posts stating hours or days`,
    );
  }
}

export async function validateExploreData(
  dataDir: string = DEFAULT_DIR,
  now: Date = new Date(),
): Promise<ValidationResult> {
  const errors: string[] = [];
  const nowDay = now.toISOString().slice(0, 10);

  const parsedTrends = trendRecordSchema
    .array()
    .safeParse(await readJson("trends.json", dataDir));
  const parsedPosts = winPostRecordSchema
    .array()
    .safeParse(await readJson("win-posts.json", dataDir));
  const parsedOpps = opportunityRecordSchema
    .array()
    .safeParse(await readJson("opportunities.json", dataDir));
  const parsedTaxonomy = taxonomySchema.safeParse(
    await readJson("taxonomy.json", dataDir),
  );
  const parsedCandidates = candidatesSchema.safeParse(
    await readJson("candidates.json", dataDir),
  );
  let streamsRaw: unknown = [];
  try {
    streamsRaw = await readJson("streams.json", dataDir);
  } catch {
    streamsRaw = [];
  }
  const parsedStreams = opportunityRecordSchema.array().safeParse(streamsRaw);

  for (const [name, result] of [
    ["trends.json", parsedTrends],
    ["win-posts.json", parsedPosts],
    ["opportunities.json", parsedOpps],
    ["taxonomy.json", parsedTaxonomy],
    ["candidates.json", parsedCandidates],
    ["streams.json", parsedStreams],
  ] as const) {
    if (!result.success) {
      for (const issue of result.error.issues) {
        errors.push(`${name}: ${issue.path.join(".")} ${issue.message}`);
      }
    }
  }

  const trends: TrendRecord[] = parsedTrends.success ? parsedTrends.data : [];
  const posts: WinPostRecord[] = parsedPosts.success ? parsedPosts.data : [];
  const opps: OpportunityRecord[] = parsedOpps.success ? parsedOpps.data : [];
  const taxonomy: Taxonomy = parsedTaxonomy.success
    ? parsedTaxonomy.data
    : ({} as Taxonomy);
  const candidates = parsedCandidates.success ? parsedCandidates.data : [];
  const streams: OpportunityRecord[] = parsedStreams.success
    ? parsedStreams.data
    : [];

  // Win posts: unique ids and urls, fetched evidence, short quotes.
  const postIds = new Set<string>();
  const postUrls = new Set<string>();
  for (const post of posts) {
    if (postIds.has(post.id)) errors.push(`win post ${post.id}: duplicate id`);
    postIds.add(post.id);
    if (postUrls.has(post.url))
      errors.push(`win post ${post.id}: duplicate url ${post.url}`);
    postUrls.add(post.url);
    if (post.evidence.httpStatus !== 200) {
      errors.push(
        `win post ${post.id}: httpStatus ${post.evidence.httpStatus}, not fetched`,
      );
    }
    const words = wordCount(post.evidence.quote);
    if (words === 0) errors.push(`win post ${post.id}: empty quote`);
    if (words > MAX_QUOTE_WORDS) {
      errors.push(
        `win post ${post.id}: quote has ${words} words (max ${MAX_QUOTE_WORDS})`,
      );
    }
    if (dayOf(post.postedAt) > nowDay) {
      errors.push(`win post ${post.id}: postedAt is in the future`);
    }
    if (post.evidence.fetchedAt > now.toISOString()) {
      errors.push(`win post ${post.id}: fetchedAt is in the future`);
    }
  }

  const trendIds = new Set<string>();
  for (const trend of trends) {
    if (trendIds.has(trend.id)) errors.push(`trend ${trend.id}: duplicate id`);
    trendIds.add(trend.id);
    checkTrend(trend, posts, taxonomy, nowDay, errors);
  }

  const oppIds = new Set<string>();
  const oppUrls = new Set<string>();
  for (const opp of opps) {
    if (oppIds.has(opp.id)) errors.push(`opportunity ${opp.id}: duplicate id`);
    oppIds.add(opp.id);
    if (oppUrls.has(opp.sourceUrl)) {
      errors.push(
        `opportunity ${opp.id}: duplicate sourceUrl ${opp.sourceUrl}`,
      );
    }
    oppUrls.add(opp.sourceUrl);
    if (opp.deadline && opp.deadline <= nowDay) {
      errors.push(
        `opportunity ${opp.id}: deadline ${opp.deadline} is not in the future`,
      );
    }
    if (opp.fitPercent !== 0) {
      errors.push(
        `opportunity ${opp.id}: fitPercent must stay 0 until fit is computed`,
      );
    }
    if (opp.trendId && !trendIds.has(opp.trendId)) {
      errors.push(`opportunity ${opp.id}: unknown trend ${opp.trendId}`);
    }
    const groups = taxonomy[opp.outcomeFamily];
    if (!groups?.[opp.category]?.[opp.subcategory]) {
      errors.push(
        `opportunity ${opp.id}: ${opp.outcomeFamily} > ${opp.category} > ${opp.subcategory} is not in taxonomy.json`,
      );
    }
  }

  const streamIds = new Set<string>();
  const streamUrls = new Set<string>();
  for (const item of streams) {
    if (streamIds.has(item.id)) errors.push(`stream ${item.id}: duplicate id`);
    streamIds.add(item.id);
    if (streamUrls.has(item.sourceUrl))
      errors.push(`stream ${item.id}: duplicate sourceUrl ${item.sourceUrl}`);
    streamUrls.add(item.sourceUrl);
    if (item.kind !== "self_start")
      errors.push(`stream ${item.id}: kind must be self_start`);
    if (item.timing !== "always_open")
      errors.push(`stream ${item.id}: timing must be always_open`);
    if (item.deadline !== undefined)
      errors.push(`stream ${item.id}: must not have a deadline`);
    if (!item.stream) errors.push(`stream ${item.id}: missing stream block`);
    if (item.outcomeFamily !== "money")
      errors.push(`stream ${item.id}: outcomeFamily must be money`);
  }

  for (const candidate of candidates) {
    const { group, category, subcategory } = candidate.proposed;
    if (!taxonomy[group]?.[category]?.[subcategory]) {
      errors.push(
        `candidate ${candidate.name}: proposed ${group} > ${category} > ${subcategory} is not in taxonomy.json`,
      );
    }
  }

  try {
    const log = await readFile(path.join(dataDir, "sources.log"), "utf8");
    if (log.trim().length === 0) errors.push("sources.log: empty");
  } catch {
    errors.push("sources.log: missing");
  }

  return {
    ok: errors.length === 0,
    errors,
    counts: {
      trends: trends.length,
      winPosts: posts.length,
      opportunities: opps.length,
      candidates: candidates.length,
      streams: streams.length,
    },
  };
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  const result = await validateExploreData();
  if (!result.ok) {
    console.error(`explore data invalid (${result.errors.length}):`);
    for (const error of result.errors) console.error(`- ${error}`);
    process.exit(1);
  }
  console.log(
    `explore data ok: ${result.counts.trends} trends, ${result.counts.winPosts} win posts, ${result.counts.opportunities} opportunities, ${result.counts.candidates} candidates, ${result.counts.streams} streams`,
  );
}
