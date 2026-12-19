import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "./schema/index.ts";
import { DEMO_SPACE, seedDemoSpace } from "./seed.ts";

const url = process.env.DATABASE_URL;
const TABLES = [
  "spaces",
  "knowledge_items",
  "goals",
  "playbook_templates",
  "playbooks",
  "tasks",
  "dependencies",
  "approvals",
  "agent_runs",
  "outputs",
  "results",
  "providers",
  "requests",
  "events",
];

describe("Postgres schema and seed", {
  skip: !url && "DATABASE_URL not set",
}, () => {
  const client = postgres(url ?? "");
  const db = drizzle(client, { schema });
  after(() => client.end());

  it("should have every contract table after migrating when migrations run", async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
    const rows = await client<{ table_name: string }[]>`
      select table_name from information_schema.tables where table_schema = 'public'
    `;
    const names = new Set(rows.map((row) => row.table_name));
    for (const table of TABLES)
      assert.ok(names.has(table), `missing table ${table}`);
  });

  it("should insert the demo London café Space when seeded", async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
    await seedDemoSpace(db);
    const [space] = await db
      .select()
      .from(schema.spaces)
      .where(sql`${schema.spaces.id} = ${DEMO_SPACE.id}`);
    assert.equal(space?.name, DEMO_SPACE.name);
    assert.equal(space?.location, DEMO_SPACE.location);
  });
});
