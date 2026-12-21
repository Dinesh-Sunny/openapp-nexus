// Idempotent batch ingest for Explore opportunities. Reads a batch JSON file
// ({ source, log, records }) produced by a collector, validates every record
// against the contract schema and the Explore rules, skips records whose
// sourceUrl or id already exists, appends the new ones to
// data/explore/opportunities.json and appends the batch's fetch log lines to
// data/explore/sources.log. Run: node scripts/explore/ingest.ts --file batch.json
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  type OpportunityRecord,
  opportunityRecordSchema,
  type Taxonomy,
  taxonomySchema,
} from "../../src/features/explore/schema.ts";

const DEFAULT_DIR = path.join(process.cwd(), "data", "explore");

interface Batch {
  source: string;
  log?: string[];
  records: unknown[];
}

function argValue(flag: string): string | undefined {
  const i = process.argv.indexOf(flag);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, "utf8"));
}

async function main(): Promise<void> {
  const file = argValue("--file");
  if (!file) {
    console.error("usage: node scripts/explore/ingest.ts --file <batch.json>");
    process.exit(2);
  }
  const dataDir = argValue("--dir") ?? DEFAULT_DIR;
  const batch = (await readJson(file)) as Batch;
  const taxonomy = taxonomySchema.parse(
    await readJson(path.join(dataDir, "taxonomy.json")),
  ) as Taxonomy;
  const existing = (await readJson(
    path.join(dataDir, "opportunities.json"),
  )) as OpportunityRecord[];

  const now = new Date();
  const nowDay = now.toISOString().slice(0, 10);
  const byUrl = new Map(existing.map((o) => [o.sourceUrl, o]));
  const ids = new Set(existing.map((o) => o.id));

  const added: OpportunityRecord[] = [];
  const skipped: string[] = [];
  const errors: string[] = [];
  const seenUrls = new Set<string>();
  const seenIds = new Set<string>();

  for (const raw of batch.records) {
    const parsed = opportunityRecordSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(
        `${String((raw as { id?: string })?.id ?? "?")}: ${parsed.error.issues
          .map((i) => `${i.path.join(".")} ${i.message}`)
          .join("; ")}`,
      );
      continue;
    }
    const record = parsed.data;
    if (record.deadline && record.deadline <= nowDay) {
      skipped.push(`${record.id}: deadline ${record.deadline} not future`);
      continue;
    }
    if (record.fitPercent !== 0) {
      errors.push(`${record.id}: fitPercent must be 0`);
      continue;
    }
    const groups = taxonomy[record.outcomeFamily];
    if (!groups?.[record.category]?.[record.subcategory]) {
      errors.push(
        `${record.id}: ${record.outcomeFamily} > ${record.category} > ${record.subcategory} not in taxonomy.json`,
      );
      continue;
    }
    if (seenUrls.has(record.sourceUrl) || seenIds.has(record.id)) {
      skipped.push(`${record.id}: duplicate in batch`);
      continue;
    }
    seenUrls.add(record.sourceUrl);
    seenIds.add(record.id);
    if (byUrl.has(record.sourceUrl) || ids.has(record.id)) {
      skipped.push(`${record.id}: already ingested`);
      continue;
    }
    ids.add(record.id);
    added.push(record);
  }

  if (errors.length > 0) {
    console.error(`batch ${batch.source} rejected (${errors.length} errors):`);
    for (const e of errors) console.error(`- ${e}`);
    process.exit(1);
  }

  const merged = [...existing, ...added].sort((a, b) =>
    (a.deadline ?? "9999") < (b.deadline ?? "9999")
      ? -1
      : (a.deadline ?? "9999") > (b.deadline ?? "9999")
        ? 1
        : 0,
  );
  await writeFile(
    path.join(dataDir, "opportunities.json"),
    `${JSON.stringify(merged, null, 2)}\n`,
  );
  if (batch.log && batch.log.length > 0) {
    const logPath = path.join(dataDir, "sources.log");
    let current = "";
    try {
      current = await readFile(logPath, "utf8");
    } catch {
      current = "";
    }
    const sep = current.length > 0 && !current.endsWith("\n") ? "\n" : "";
    await writeFile(logPath, `${current}${sep}${batch.log.join("\n")}\n`);
  }
  console.log(
    `ingested ${batch.source}: added ${added.length}, skipped ${skipped.length}, total ${merged.length}`,
  );
  if (skipped.length > 0) {
    console.log(`skipped sample: ${skipped.slice(0, 5).join(" | ")}`);
  }
}

await main();
