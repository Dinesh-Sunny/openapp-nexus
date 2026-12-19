// Demo seed: one London café brand Space, matching the demo story.
import { pathToFileURL } from "node:url";
import { createDb, type Db } from "./index.ts";
import { spaces } from "./schema/index.ts";

export const DEMO_SPACE = {
  id: "spc_cafe",
  name: "Brew & Bloom",
  type: "business",
  location: "Wembley Park, London",
  agentMode: "ask_first",
  allowPromotion: false,
  status: "active",
  monthlyBudget: { amount: 50_000, currency: "GBP" },
  openingHours: [
    { day: "mon", opensAt: "07:30", closesAt: "16:00" },
    { day: "tue", opensAt: "07:30", closesAt: "16:00" },
    { day: "wed", opensAt: "07:30", closesAt: "16:00" },
    { day: "thu", opensAt: "07:30", closesAt: "16:00" },
    { day: "fri", opensAt: "07:30", closesAt: "16:00" },
    { day: "sat", opensAt: "08:00", closesAt: "17:00" },
    { day: "sun", opensAt: "08:00", closesAt: "16:00" },
  ],
} as const satisfies typeof spaces.$inferInsert;

export async function seedDemoSpace(db: Db) {
  await db.insert(spaces).values(DEMO_SPACE).onConflictDoNothing();
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const db = createDb();
  await seedDemoSpace(db);
  console.log(`Seeded demo Space ${DEMO_SPACE.id}`);
  process.exit(0);
}
