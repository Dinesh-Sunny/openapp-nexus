// Demo seed: one London café brand Space and real, sourced playbook templates.
// Every playbook is a documented play by a real business with a public source
// URL and a verbatim receipt quote from that source.
import { pathToFileURL } from "node:url";
import { sql } from "drizzle-orm";
import { playbookText } from "../features/playbooks/schema.ts";
import { providerText } from "../features/providers/schema.ts";
import { embedTexts } from "../lib/ai/client.ts";
import { createDb, type Db } from "./index.ts";
import { playbookTemplates, providers, spaces } from "./schema/index.ts";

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

export const PLAYBOOKS = [
  {
    id: "pbt_prepaid_subs",
    version: 1,
    title: "Prepaid coffee subscription with strike-through pricing",
    method:
      "Redesigned the subscription enrollment offer around prepaid plans: customers pay in advance for a set number of deliveries for a steeper discount, with strike-through pricing, a free mug on the first recurring order, and upgrade, pause and swap controls.",
    sourceStory:
      "Compass Coffee moved its subscription program to Ordergroove and made prepaid plans the main offer.",
    businessName: "Compass Coffee",
    owner: "Joel Shetterly, Head of Brand, Compass Coffee",
    result:
      "122% increase in total subscription revenue and 173% more active subscribers; prepaid subscribers have 30% higher lifetime revenue.",
    sourceUrl:
      "https://www.ordergroove.com/case-studies/compass-coffee-amps-up-total-revenue-by-122-with-prepaid-subscriptions/",
    sourceQuote: "122% increase in total subscription revenue",
    tags: ["subscriptions", "recurring revenue", "pricing", "cafe"],
    industry: "cafe",
    status: "live",
  },
  {
    id: "pbt_loyalty_winback",
    version: 1,
    title: "Loyalty program plus win-back email and text",
    method:
      "Adopted Square Loyalty and Square Marketing to reward repeat visits and win back lapsed customers with targeted email and text campaigns, including a $5 coupon to loyalty customers.",
    sourceStory:
      "The Daily Beet added loyalty and marketing tools to bring regulars and lapsed customers back.",
    businessName: "The Daily Beet",
    owner: "Dylan Maisel, owner, The Daily Beet",
    result:
      "Earned $88,000 in attributed sales from Square Marketing and Loyalty programs in 2024; sales grew 27% within six months.",
    sourceUrl:
      "https://squareup.com/us/en/the-bottom-line/case-studies/the-daily-beet",
    sourceQuote:
      "Overall, The Daily Beet earned $88,000 in attributed sales from Square Marketing and Loyalty programs in 2024.",
    tags: ["loyalty", "email marketing", "text marketing", "repeat visits"],
    industry: "cafe",
    status: "live",
  },
  {
    id: "pbt_local_ads",
    version: 1,
    title: "Local paid ads on Yelp, Facebook and Google",
    method:
      "Runs all marketing online with paid campaigns on Yelp, Facebook and Google, gives check-in discounts through the Yelp app, and uses a loyalty program and direct mail, spending about two hours a week.",
    sourceStory:
      "Trailercakes put its whole marketing budget into local online ads and loyalty.",
    businessName: "Trailercakes",
    owner: "Heather Zidell, owner, Trailercakes",
    result:
      "9,677 Facebook likes and 7,024 followers on Twitter and Instagram; one regular Yelp-sourced customer spends about $300 a year off a $3 ad.",
    sourceUrl:
      "https://streetfightmag.com/2016/02/02/case-study-bakery-takes-digital-approach-to-local-marketing/",
    sourceQuote:
      "9,677 ‘likes’ on Facebook and a combined 7,024 followers on Twitter and Instagram.",
    tags: ["local ads", "yelp", "loyalty", "social media", "bakery"],
    industry: "cafe",
    status: "live",
  },
  {
    id: "pbt_tiktok_live",
    version: 1,
    title: "Daily TikTok Shop livestreams",
    method:
      "Set up a TikTok Shop and livestreams most days from 9am to 9:30pm, with the founder presenting at first and a team of nine presenters built to support the growth.",
    sourceStory:
      "Candy's Cupcakes turned a 2023 TikTok Shop launch into a daily livestream operation.",
    businessName: "Candy's Cupcakes",
    owner: "Candice Bannister, founder, Candy's Cupcakes",
    result:
      "Sales through TikTok Shop rose from £470k in 2024 to £782k in 2025.",
    sourceUrl:
      "https://bakeryinfo.co.uk/people/tiktok-on-the-clock-how-social-media-is-shaping-bakery-recruitment/725616.article",
    sourceQuote:
      "Sales generated through the social media marketplace rose from £470k in 2024 to £782k in 2025",
    tags: ["tiktok", "social commerce", "livestream", "bakery"],
    industry: "cafe",
    status: "live",
  },
] as const satisfies readonly (typeof playbookTemplates.$inferInsert)[];

// Clearly marked DEMO creators for the showcase: realistic London personas, not real people.
export const DEMO_PROVIDERS = [
  {
    id: "prv_maya",
    name: "Maya Okafor",
    location: "Wembley Park, London",
    niches: ["food", "cafe", "brunch"],
    platforms: ["instagram", "tiktok"],
    rate: { amount: 12_000, currency: "GBP" },
    verified: true,
    rating: 4.9,
    completedJobs: 38,
    bio: "Café and brunch photographer who shoots window-seat morning light and menu close-ups for independent coffee shops across north-west London.",
    isDemo: true,
    status: "active",
  },
  {
    id: "prv_tom",
    name: "Tom Adeyemi",
    location: "Harrow, London",
    niches: ["lifestyle", "local", "community"],
    platforms: ["instagram", "facebook"],
    rate: { amount: 9_000, currency: "GBP" },
    verified: true,
    rating: 4.8,
    completedJobs: 24,
    bio: "Local lifestyle creator telling neighbourhood stories: regulars, staff and the everyday rituals that make a high street café worth a visit.",
    isDemo: true,
    status: "active",
  },
  {
    id: "prv_priya",
    name: "Priya Shah",
    location: "Kingsbury, London",
    niches: ["video", "short-form", "food"],
    platforms: ["tiktok", "youtube", "instagram"],
    rate: { amount: 15_000, currency: "GBP" },
    verified: true,
    rating: 4.9,
    completedJobs: 31,
    bio: "Short-form video producer editing vertical clips, pours and behind-the-counter moments for food and drink brands, with hooks tuned for TikTok and Reels.",
    isDemo: true,
    status: "active",
  },
  {
    id: "prv_jess",
    name: "Jess Whitfield",
    location: "Ealing, London",
    niches: ["food", "bakery", "cafe"],
    platforms: ["instagram"],
    rate: { amount: 8_000, currency: "GBP" },
    verified: false,
    rating: 4.7,
    completedJobs: 12,
    bio: "Food writer and Instagram photographer covering pastries, seasonal menus and table settings for bakeries and cafés in west London.",
    isDemo: true,
    status: "active",
  },
] as const satisfies readonly (typeof providers.$inferInsert)[];

export async function seedProviders(db: Db) {
  const { vectors, model, offline } = await embedTexts(
    DEMO_PROVIDERS.map((row) => providerText(row)),
  );
  console.log(
    `Provider embeddings: ${model}${offline ? " (offline ranking fallback)" : ""}`,
  );
  for (const [index, row] of DEMO_PROVIDERS.entries()) {
    const embedding = vectors[index];
    if (!embedding) throw new Error(`missing embedding for ${row.id}`);
    const values = {
      ...row,
      niches: [...row.niches],
      platforms: [...row.platforms],
      rate: { ...row.rate },
      embedding,
      embeddingModel: model,
      updatedAt: new Date(),
    };
    await db
      .insert(providers)
      .values(values)
      .onConflictDoUpdate({
        target: providers.id,
        set: {
          name: sql`excluded.name`,
          location: sql`excluded.location`,
          niches: sql`excluded.niches`,
          platforms: sql`excluded.platforms`,
          rate: sql`excluded.rate`,
          verified: sql`excluded.verified`,
          rating: sql`excluded.rating`,
          completedJobs: sql`excluded.completed_jobs`,
          avatarUrl: sql`excluded.avatar_url`,
          bio: sql`excluded.bio`,
          isDemo: sql`excluded.is_demo`,
          status: sql`excluded.status`,
          embedding: sql`excluded.embedding`,
          embeddingModel: sql`excluded.embedding_model`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }
}

export async function seedPlaybooks(db: Db) {
  const { vectors, model, offline } = await embedTexts(
    PLAYBOOKS.map((row) => playbookText(row)),
  );
  console.log(
    `Playbook embeddings: ${model}${offline ? " (offline ranking fallback)" : ""}`,
  );
  for (const [index, row] of PLAYBOOKS.entries()) {
    const embedding = vectors[index];
    if (!embedding) throw new Error(`missing embedding for ${row.id}`);
    const values = {
      ...row,
      tags: [...row.tags],
      embedding,
      embeddingModel: model,
      updatedAt: new Date(),
    };
    await db
      .insert(playbookTemplates)
      .values(values)
      .onConflictDoUpdate({
        target: playbookTemplates.id,
        set: {
          version: sql`excluded.version`,
          title: sql`excluded.title`,
          method: sql`excluded.method`,
          sourceStory: sql`excluded.source_story`,
          businessName: sql`excluded.business_name`,
          owner: sql`excluded.owner`,
          result: sql`excluded.result`,
          sourceUrl: sql`excluded.source_url`,
          sourceQuote: sql`excluded.source_quote`,
          tags: sql`excluded.tags`,
          industry: sql`excluded.industry`,
          status: sql`excluded.status`,
          embedding: sql`excluded.embedding`,
          embeddingModel: sql`excluded.embedding_model`,
          updatedAt: sql`excluded.updated_at`,
        },
      });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const db = createDb();
  await seedDemoSpace(db);
  await seedPlaybooks(db);
  await seedProviders(db);
  console.log(
    `Seeded demo Space ${DEMO_SPACE.id}, ${PLAYBOOKS.length} playbook templates and ${DEMO_PROVIDERS.length} demo creators`,
  );
  process.exit(0);
}
