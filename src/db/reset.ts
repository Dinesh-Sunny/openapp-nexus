// Fresh-start reset: removes every Space and everything under it (goals,
// playbooks, tasks, outputs, runs, approvals, knowledge, events, matches) and
// the demo creators, so Studio shows what a first-time visitor sees.
// Keeps the sourced playbook library (playbook_templates) and real creators.
// Irreversible. Run: pnpm db:reset (asks you to type the database host).
import { createInterface } from "node:readline/promises";
import { pathToFileURL } from "node:url";
import postgres from "postgres";

/** User data tables; TRUNCATE ... CASCADE never reaches playbook_templates or providers (nothing there references these). */
const USER_TABLES = [
  "spaces",
  "knowledge_items",
  "goals",
  "playbooks",
  "tasks",
  "dependencies",
  "outputs",
  "results",
  "matches",
  "approvals",
  "agent_runs",
  "idempotency_keys",
  "requests",
  "events",
] as const;

async function main() {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const host = new URL(url).host;

  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(
    `This deletes all Spaces, threads and demo creators on ${host}.\nType the host to confirm: `,
  );
  rl.close();
  if (answer.trim() !== host) {
    console.log("Host did not match. Nothing changed.");
    return;
  }

  const sql = postgres(url, { max: 1 });
  try {
    await sql.begin(async (tx) => {
      await tx`TRUNCATE ${tx(USER_TABLES)} CASCADE`;
      await tx`DELETE FROM providers WHERE is_demo = true`;
    });
    const [kept] = await sql<{ templates: number; creators: number }[]>`
      SELECT
        (SELECT count(*)::int FROM playbook_templates) AS templates,
        (SELECT count(*)::int FROM providers) AS creators`;
    console.log(
      `Done. Spaces and threads cleared. Kept ${kept?.templates ?? 0} playbooks and ${kept?.creators ?? 0} real creators.`,
    );
  } finally {
    await sql.end();
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
