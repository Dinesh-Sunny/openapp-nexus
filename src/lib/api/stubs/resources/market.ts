// Sample marketplace for Get hired, kept in this browser until real listings,
// people and messaging land. Everything here is SAMPLE data (marked
// `sample: true`, shown with a "Sample" label) so the flows can be used end
// to end: find jobs, apply, hire people, send offers, message, get paid.
// Same contract shapes as the real endpoints: swapping is removing it from
// ../registry.ts.
import type { Schema } from "../../index.ts";
import { STUB_HEADER } from "../respond.ts";
import type { StubResource, StubRoute } from "../types.ts";

type Job = Schema<"Job">;
type Talent = Schema<"Talent">;
type Conversation = Schema<"Conversation">;
type ChatMessage = Schema<"ChatMessage">;
type HireOffer = Schema<"HireOffer">;
type Payout = Schema<"Payout">;

const KEY = "openapp:sample-market:v1";
const ME = "prv_you";

type State = {
  jobs: Job[];
  talent: Talent[];
  conversations: Conversation[];
  messages: ChatMessage[];
  offers: HireOffer[];
  payouts: Payout[];
};

const gbp = (pounds: number) => ({ amount: pounds * 100, currency: "GBP" });
const daysAgo = (n: number) =>
  new Date(Date.now() - n * 86_400_000).toISOString();
const inDays = (n: number) =>
  new Date(Date.now() + n * 86_400_000).toISOString();

function job(
  id: string,
  title: string,
  business: { name: string; location?: string; about?: string },
  pounds: number,
  category: string,
  skills: string[],
  brief: string,
  opts: Partial<Job> = {},
): Job {
  return {
    id,
    providerId: ME,
    title,
    brief,
    business,
    category,
    skills,
    price: gbp(pounds),
    fee: gbp(Math.round(pounds * 0.1)),
    status: "open",
    format: "online",
    timeSlotAt: inDays(7),
    sample: true,
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
    etag: `${id}-1`,
    ...opts,
  };
}

function person(
  id: string,
  name: string,
  headline: string,
  location: string,
  skills: string[],
  pounds: number,
  rateUnit: Talent["rateUnit"],
  extra: Partial<Talent> = {},
): Talent {
  return {
    id,
    name,
    headline,
    location,
    skills,
    rate: gbp(pounds),
    rateUnit,
    available: true,
    format: "online",
    sample: true,
    ...extra,
  };
}

function seed(): State {
  const jobs: Job[] = [
    job(
      "job_s01",
      "Write 5 LinkedIn posts for a new bakery",
      {
        name: "Crumb & Co",
        location: "Leeds",
        about: "Family bakery opening a second shop.",
      },
      150,
      "Writing",
      ["Copywriting", "LinkedIn"],
      "We open our second shop next month. We need 5 short LinkedIn posts in a warm, local voice: opening day, our bakers, a behind-the-scenes, a customer story and a thank you.\n\nDeliver: 5 posts with a suggested image idea each.",
    ),
    job(
      "job_s02",
      "Fix checkout bug on a Shopify store",
      {
        name: "Northfield Candles",
        location: "Remote",
        about: "Hand-poured candles sold online.",
      },
      220,
      "Development",
      ["Shopify", "Liquid", "JavaScript"],
      "Customers on mobile Safari can't apply discount codes at checkout. Find the cause, fix it on a duplicate theme and show us before publishing.",
      { format: "online" },
    ),
    job(
      "job_s03",
      "Product photos for 12 candles",
      { name: "Northfield Candles", location: "Manchester" },
      300,
      "Photography",
      ["Product photography", "Lightroom"],
      "12 products, white background plus 3 lifestyle shots. We send the products to you; returned after.",
      { format: "in_person" },
    ),
    job(
      "job_s04",
      "Edit a 10-minute YouTube video",
      {
        name: "Pocket Finance UK",
        location: "Remote",
        about: "Money tips channel, 40k subscribers.",
      },
      180,
      "Video",
      ["Premiere Pro", "Captions", "YouTube"],
      "Raw footage is ready. Cut to 10 minutes, add captions, lower thirds and simple zooms. Two rounds of changes.",
    ),
    job(
      "job_s05",
      "Set up Google Business Profile",
      { name: "Bright Smile Dental", location: "Birmingham" },
      120,
      "Marketing",
      ["Local SEO", "Google Business Profile"],
      "Claim and complete our profile: hours, services, 10 photos, first 3 posts. We approve before anything goes live.",
    ),
    job(
      "job_s06",
      "Build a landing page in Webflow",
      { name: "Stride Physio", location: "Remote" },
      450,
      "Design",
      ["Webflow", "UI design"],
      "One page for our new back-pain course: hero, benefits, 3 testimonials, pricing and a booking button. We have copy and brand colours.",
    ),
    job(
      "job_s07",
      "Translate a menu into Spanish and French",
      { name: "Olive Tree Kitchen", location: "Bristol" },
      90,
      "Writing",
      ["Translation", "Spanish", "French"],
      "Two-page menu, about 600 words. Keep dish names; translate descriptions naturally.",
    ),
    job(
      "job_s08",
      "Run a TikTok for 4 weeks",
      {
        name: "Glow Lab Skincare",
        location: "Remote",
        about: "Small UK skincare brand.",
      },
      800,
      "Marketing",
      ["TikTok", "Short video", "Content planning"],
      "Plan and post 3 videos a week for 4 weeks. We send products and approve each video before it goes live. All paid posts labelled #ad.",
    ),
    job(
      "job_s09",
      "Clean and dedupe a 5,000-row customer list",
      { name: "Harbour Gym", location: "Remote" },
      140,
      "Data",
      ["Excel", "Google Sheets", "Data cleaning"],
      "Merge duplicates, fix phone formats, split names. Deliver a clean sheet and a short note of what changed.",
    ),
    job(
      "job_s10",
      "Design a logo and simple brand kit",
      { name: "Fern & Field Florist", location: "Remote" },
      350,
      "Design",
      ["Logo design", "Branding", "Figma"],
      "Logo (3 concepts, 2 rounds), colours, fonts and a one-page brand sheet.",
    ),
  ];
  // You already applied to one and are working on another.
  jobs[1] = {
    ...jobs[1],
    status: "applied",
    applicationNote:
      "I've fixed this exact Safari discount bug on two stores before.",
  } as Job;
  jobs[4] = { ...jobs[4], status: "accepted" } as Job;

  const talent: Talent[] = [
    person(
      "tal_s01",
      "Amara Okafor",
      "Brand designer for small businesses",
      "London",
      ["Logo design", "Branding", "Figma", "Packaging"],
      45,
      "hour",
      {
        rating: 4.9,
        reviews: 38,
        jobsDone: 52,
        responseTime: "within 2 hours",
        bio: "8 years designing brands for cafés, salons and shops. I keep it simple: one strong mark, a clear palette, and files you can actually use.",
        portfolio: [
          {
            title: "Little Bean café rebrand",
            summary: "Logo, cups and signage for a 3-site café.",
          },
          { title: "Salon Noor", summary: "Brand kit and price list design." },
        ],
        reviewQuotes: [
          {
            by: "Café owner, Hackney",
            text: "Fast, clear and the logo works everywhere.",
          },
        ],
      },
    ),
    person(
      "tal_s02",
      "Tom Reilly",
      "Shopify developer, fixes and speed",
      "Manchester",
      ["Shopify", "Liquid", "JavaScript", "Site speed"],
      55,
      "hour",
      {
        rating: 4.8,
        reviews: 61,
        jobsDone: 90,
        responseTime: "within 1 hour",
        bio: "I fix Shopify stores: checkout bugs, slow themes, broken apps. You see the fix on a copy before anything goes live.",
        portfolio: [
          {
            title: "Checkout fix for a candle shop",
            summary: "Mobile discount bug fixed in a day.",
          },
        ],
        reviewQuotes: [
          { by: "Online shop owner", text: "Found the bug in an hour." },
        ],
      },
    ),
    person(
      "tal_s03",
      "Priya Shah",
      "Short-form video editor (TikTok, Reels, Shorts)",
      "Leicester",
      ["Premiere Pro", "CapCut", "Captions", "TikTok"],
      120,
      "day",
      {
        rating: 4.9,
        reviews: 27,
        jobsDone: 41,
        responseTime: "same day",
        bio: "Hooks in the first second, captions people read, edits that keep people watching.",
        portfolio: [
          {
            title: "Skincare brand, 30 videos",
            summary: "Monthly TikTok edits for a UK brand.",
          },
        ],
      },
    ),
    person(
      "tal_s04",
      "James Walker",
      "Local SEO and Google Business Profile",
      "Birmingham",
      ["Local SEO", "Google Business Profile", "Reviews"],
      300,
      "project",
      {
        rating: 4.7,
        reviews: 19,
        jobsDone: 24,
        responseTime: "within a day",
        bio: "I get local businesses found on Google Maps: complete profiles, photos, posts and an honest review routine.",
      },
    ),
    person(
      "tal_s05",
      "Sofia Martins",
      "Copywriter: websites, emails, LinkedIn",
      "Remote (Lisbon)",
      ["Copywriting", "Email", "LinkedIn", "Portuguese"],
      40,
      "hour",
      {
        rating: 5,
        reviews: 22,
        jobsDone: 30,
        responseTime: "within 3 hours",
        bio: "Clear words that sound like you. Native Portuguese, fluent English.",
      },
    ),
    person(
      "tal_s06",
      "Daniel Kim",
      "Webflow and Framer sites",
      "Remote",
      ["Webflow", "Framer", "UI design"],
      400,
      "project",
      {
        rating: 4.8,
        reviews: 33,
        jobsDone: 47,
        responseTime: "within 2 hours",
        bio: "Landing pages that load fast and convert. Hand-over video so you can edit it yourself.",
      },
    ),
    person(
      "tal_s07",
      "Hannah Lewis",
      "Product photographer",
      "Bristol",
      ["Product photography", "Lightroom", "Styling"],
      250,
      "day",
      {
        rating: 4.9,
        reviews: 44,
        jobsDone: 60,
        responseTime: "same day",
        format: "in_person",
        bio: "Clean white-background shots and lifestyle sets in my Bristol studio. Products returned tracked.",
      },
    ),
    person(
      "tal_s08",
      "Kwame Mensah",
      "Data cleaning and spreadsheets",
      "Remote",
      ["Excel", "Google Sheets", "SQL"],
      35,
      "hour",
      {
        rating: 4.6,
        reviews: 15,
        jobsDone: 20,
        responseTime: "within a day",
        available: false,
        bio: "Messy lists into clean, useful sheets. Back next week.",
      },
    ),
  ];

  const conversations: Conversation[] = [
    {
      id: "cnv_s01",
      jobId: "job_s02",
      withName: "Northfield Candles",
      withHeadline: "Fix checkout bug on a Shopify store",
      lastMessage: "Thanks, can you start Monday?",
      unread: 1,
      updatedAt: daysAgo(0.1),
      sample: true,
    },
    {
      id: "cnv_s02",
      talentId: "tal_s01",
      withName: "Amara Okafor",
      withHeadline: "Brand designer for small businesses",
      lastMessage: "Happy to help. What's the deadline?",
      unread: 0,
      updatedAt: daysAgo(1),
      sample: true,
    },
    {
      id: "cnv_s03",
      jobId: "job_s05",
      withName: "Bright Smile Dental",
      withHeadline: "Set up Google Business Profile",
      lastMessage: "Offer accepted. Welcome aboard!",
      unread: 0,
      updatedAt: daysAgo(2),
      sample: true,
    },
  ];
  const messages: ChatMessage[] = [
    {
      id: "msg_s01",
      conversationId: "cnv_s01",
      from: "you",
      text: "Hi, I've fixed this exact Safari discount bug on two stores before. Happy to look today.",
      createdAt: daysAgo(0.3),
    },
    {
      id: "msg_s02",
      conversationId: "cnv_s01",
      from: "them",
      text: "Thanks, can you start Monday?",
      createdAt: daysAgo(0.1),
    },
    {
      id: "msg_s03",
      conversationId: "cnv_s02",
      from: "you",
      text: "Hi Amara, I need a logo for a florist. Are you free this month?",
      createdAt: daysAgo(1.2),
    },
    {
      id: "msg_s04",
      conversationId: "cnv_s02",
      from: "them",
      text: "Happy to help. What's the deadline?",
      createdAt: daysAgo(1),
    },
    {
      id: "msg_s05",
      conversationId: "cnv_s03",
      from: "them",
      text: "We'd love you to set up our profile. Offer below.",
      createdAt: daysAgo(3),
      offerId: "hof_s01",
    },
    {
      id: "msg_s06",
      conversationId: "cnv_s03",
      from: "system",
      text: "Offer accepted. Welcome aboard!",
      createdAt: daysAgo(2),
    },
  ];
  const offers: HireOffer[] = [
    {
      id: "hof_s01",
      direction: "received",
      conversationId: "cnv_s03",
      counterpartName: "Bright Smile Dental",
      title: "Set up Google Business Profile",
      brief: "Claim and complete our profile, 10 photos, first 3 posts.",
      price: gbp(120),
      dueOn: inDays(10).slice(0, 10),
      status: "accepted",
      createdAt: daysAgo(3),
    },
    {
      id: "hof_s02",
      direction: "received",
      conversationId: "cnv_s01",
      counterpartName: "Northfield Candles",
      title: "Fix checkout bug on a Shopify store",
      brief: "Fix the mobile Safari discount bug on a duplicate theme.",
      price: gbp(220),
      dueOn: inDays(5).slice(0, 10),
      status: "sent",
      createdAt: daysAgo(0.1),
    },
  ];
  messages.push({
    id: "msg_s07",
    conversationId: "cnv_s01",
    from: "them",
    text: "Sent you an offer for it.",
    createdAt: daysAgo(0.09),
    offerId: "hof_s02",
  });
  const payouts: Payout[] = [
    {
      id: "pyo_s01",
      providerId: ME,
      jobId: "job_x1",
      amount: gbp(180),
      status: "sent",
      sentAt: daysAgo(12),
      createdAt: daysAgo(13),
    },
    {
      id: "pyo_s02",
      providerId: ME,
      jobId: "job_x2",
      amount: gbp(95),
      status: "sent",
      sentAt: daysAgo(30),
      createdAt: daysAgo(31),
    },
    {
      id: "pyo_s03",
      providerId: ME,
      jobId: "job_x3",
      amount: gbp(240),
      status: "pending",
      createdAt: daysAgo(1),
    },
  ];
  return { jobs, talent, conversations, messages, offers, payouts };
}

function read(): State {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    // Storage blocked or corrupt: start from the sample.
  }
  const fresh = seed();
  write(fresh);
  return fresh;
}

function write(state: State) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage blocked: changes last for this visit only.
  }
}

/** Starts the sample over (used by the "Reset sample" link). */
export function resetSampleMarket() {
  write(seed());
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { [STUB_HEADER]: "market" } });
const notFound = (what: string) =>
  json(
    {
      type: "https://openapp.ai/problems/not_found",
      title: "Not found",
      status: 404,
      detail: `No ${what} with that id.`,
      code: "not_found",
      retryable: false,
      requestId: "stub-market",
    },
    404,
  );
const bad = (detail: string) =>
  json(
    {
      type: "https://openapp.ai/problems/bad_request",
      title: "Check the details",
      status: 400,
      detail,
      code: "bad_request",
      retryable: false,
      requestId: "stub-market",
    },
    400,
  );

const segment = (request: Request, index: number) =>
  new URL(request.url).pathname.split("/").filter(Boolean).at(index) ?? "";
const id = (prefix: string) =>
  `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
const now = () => new Date().toISOString();

async function body<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function touch(state: State, conversationId: string, last: string, unread = 0) {
  state.conversations = state.conversations.map((c) =>
    c.id === conversationId
      ? { ...c, lastMessage: last.slice(0, 200), updatedAt: now(), unread }
      : c,
  );
}

/** A sample person answers once, so the thread feels real. Clearly labelled. */
function sampleReply(conversationId: string) {
  setTimeout(() => {
    const state = read();
    const text = "Thanks! Got it. (Sample reply)";
    state.messages.push({
      id: id("msg"),
      conversationId,
      from: "them",
      text,
      createdAt: now(),
    });
    touch(state, conversationId, text, 1);
    write(state);
    window.dispatchEvent(new Event("openapp:market"));
  }, 1500);
}

/** Set while someone is signed in (see AccountMenu): real data takes over. */
export const SIGNED_IN_KEY = "openapp:signed-in";
export function signedIn(): boolean {
  try {
    return window.localStorage.getItem(SIGNED_IN_KEY) === "1";
  } catch {
    return false;
  }
}

const marketRoutes: StubRoute[] = [
  // Jobs
  {
    method: "GET",
    path: "/jobs",
    respond: (request) => {
      const status = new URL(request.url).searchParams.get("status");
      const all = read().jobs;
      const items = status
        ? all.filter((j) => status.split(",").includes(j.status))
        : all;
      return json({ items });
    },
  },
  {
    method: "GET",
    path: "/jobs/{jobId}",
    respond: (request) => {
      const job = read().jobs.find((j) => j.id === segment(request, -1));
      return job ? json(job) : notFound("job");
    },
  },
  {
    method: "POST",
    path: "/jobs/{jobId}/apply",
    respond: async (request) => {
      const jobId = segment(request, -2);
      const input = await body<{ note?: string }>(request);
      const state = read();
      const job = state.jobs.find((j) => j.id === jobId);
      if (!job) return notFound("job");
      const note = input?.note?.trim().slice(0, 1000);
      const updated: Job = {
        ...job,
        status: "applied",
        ...(note ? { applicationNote: note } : {}),
        updatedAt: now(),
      };
      state.jobs = state.jobs.map((j) => (j.id === jobId ? updated : j));
      // Applying opens a conversation with the business.
      let conv = state.conversations.find((c) => c.jobId === jobId);
      if (!conv) {
        conv = {
          id: id("cnv"),
          jobId,
          withName: job.business?.name ?? "The business",
          withHeadline: job.title,
          unread: 0,
          updatedAt: now(),
          sample: true,
        };
        state.conversations.unshift(conv);
      }
      const text = note || `I'd like to do "${job.title}".`;
      state.messages.push({
        id: id("msg"),
        conversationId: conv.id,
        from: "you",
        text,
        createdAt: now(),
      });
      touch(state, conv.id, text);
      write(state);
      sampleReply(conv.id);
      return json(updated, 201);
    },
  },
  // People to hire
  {
    method: "GET",
    path: "/talent",
    respond: (request) => {
      const q = (new URL(request.url).searchParams.get("q") ?? "")
        .trim()
        .toLowerCase();
      const items = read().talent.filter(
        (t) =>
          !q ||
          `${t.name} ${t.headline} ${t.skills.join(" ")} ${t.location ?? ""}`
            .toLowerCase()
            .includes(q),
      );
      return json({ items });
    },
  },
  {
    method: "GET",
    path: "/talent/{talentId}",
    respond: (request) => {
      const t = read().talent.find((x) => x.id === segment(request, -1));
      return t ? json(t) : notFound("person");
    },
  },
  // Conversations
  {
    method: "GET",
    path: "/conversations",
    respond: () =>
      json({
        items: [...read().conversations].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt),
        ),
      }),
  },
  {
    method: "POST",
    path: "/conversations",
    respond: async (request) => {
      const input = await body<{
        talentId?: string;
        jobId?: string;
        text?: string;
      }>(request);
      if (!input?.talentId && !input?.jobId)
        return bad("Pick a person or a job to message.");
      const state = read();
      let conv = state.conversations.find(
        (c) =>
          (input.talentId && c.talentId === input.talentId) ||
          (input.jobId && c.jobId === input.jobId),
      );
      if (!conv) {
        const t = state.talent.find((x) => x.id === input.talentId);
        const j = state.jobs.find((x) => x.id === input.jobId);
        if (!t && !j) return notFound("person or job");
        conv = {
          id: id("cnv"),
          ...(t ? { talentId: t.id } : {}),
          ...(j ? { jobId: j.id } : {}),
          withName: t?.name ?? j?.business?.name ?? "Them",
          withHeadline: t?.headline ?? j?.title,
          unread: 0,
          updatedAt: now(),
          sample: true,
        };
        state.conversations.unshift(conv);
      }
      const text = input.text?.trim();
      if (text) {
        state.messages.push({
          id: id("msg"),
          conversationId: conv.id,
          from: "you",
          text: text.slice(0, 2000),
          createdAt: now(),
        });
        touch(state, conv.id, text);
        sampleReply(conv.id);
      }
      write(state);
      return json(
        state.conversations.find((c) => c.id === conv?.id),
        201,
      );
    },
  },
  {
    method: "GET",
    path: "/conversations/{conversationId}",
    respond: (request) => {
      const convId = segment(request, -1);
      const state = read();
      const conv = state.conversations.find((c) => c.id === convId);
      if (!conv) return notFound("conversation");
      // Opening a thread marks it read.
      if (conv.unread) {
        touch(state, convId, conv.lastMessage ?? "", 0);
        write(state);
      }
      return json({
        ...conv,
        unread: 0,
        messages: state.messages.filter((m) => m.conversationId === convId),
        offers: state.offers.filter((o) => o.conversationId === convId),
      });
    },
  },
  {
    method: "POST",
    path: "/conversations/{conversationId}/messages",
    respond: async (request) => {
      const convId = segment(request, -2);
      const input = await body<{ text?: string }>(request);
      const text = input?.text?.trim();
      if (!text) return bad("Write a message first.");
      const state = read();
      if (!state.conversations.some((c) => c.id === convId))
        return notFound("conversation");
      const message: ChatMessage = {
        id: id("msg"),
        conversationId: convId,
        from: "you",
        text: text.slice(0, 2000),
        createdAt: now(),
      };
      state.messages.push(message);
      touch(state, convId, text);
      write(state);
      sampleReply(convId);
      return json(message, 201);
    },
  },
  // Offers
  {
    method: "GET",
    path: "/hire-offers",
    respond: () => json({ items: read().offers }),
  },
  {
    method: "POST",
    path: "/hire-offers",
    respond: async (request) => {
      const input = await body<{
        talentId?: string;
        title?: string;
        brief?: string;
        price?: { amount: number; currency: string };
        dueOn?: string;
      }>(request);
      if (!input?.talentId || !input.title?.trim() || !input.price?.amount)
        return bad("Add a title and a price.");
      const state = read();
      const t = state.talent.find((x) => x.id === input.talentId);
      if (!t) return notFound("person");
      let conv = state.conversations.find((c) => c.talentId === t.id);
      if (!conv) {
        conv = {
          id: id("cnv"),
          talentId: t.id,
          withName: t.name,
          withHeadline: t.headline,
          unread: 0,
          updatedAt: now(),
          sample: true,
        };
        state.conversations.unshift(conv);
      }
      const offer: HireOffer = {
        id: id("hof"),
        direction: "sent",
        talentId: t.id,
        conversationId: conv.id,
        counterpartName: t.name,
        title: input.title.trim().slice(0, 120),
        ...(input.brief ? { brief: input.brief.slice(0, 2000) } : {}),
        price: input.price,
        ...(input.dueOn ? { dueOn: input.dueOn } : {}),
        status: "sent",
        createdAt: now(),
      };
      state.offers.unshift(offer);
      const text = `Offer sent: ${offer.title}`;
      state.messages.push({
        id: id("msg"),
        conversationId: conv.id,
        from: "you",
        text,
        offerId: offer.id,
        createdAt: now(),
      });
      touch(state, conv.id, text);
      write(state);
      sampleReply(conv.id);
      return json(offer, 201);
    },
  },
  {
    method: "POST",
    path: "/hire-offers/{offerId}/respond",
    respond: async (request) => {
      const offerId = segment(request, -2);
      const input = await body<{ decision?: "accept" | "decline" }>(request);
      if (input?.decision !== "accept" && input?.decision !== "decline")
        return bad("Accept or decline.");
      const state = read();
      const offer = state.offers.find((o) => o.id === offerId);
      if (!offer) return notFound("offer");
      if (offer.direction !== "received" || offer.status !== "sent")
        return bad("This offer can't be answered.");
      const updated: HireOffer = {
        ...offer,
        status: input.decision === "accept" ? "accepted" : "declined",
      };
      state.offers = state.offers.map((o) => (o.id === offerId ? updated : o));
      // Accepting a job offer moves the job to Accepted.
      const job = state.jobs.find(
        (j) => j.title === offer.title && j.status !== "paid",
      );
      if (job && input.decision === "accept")
        state.jobs = state.jobs.map((j) =>
          j.id === job.id ? { ...j, status: "accepted", updatedAt: now() } : j,
        );
      if (offer.conversationId) {
        const text =
          input.decision === "accept"
            ? `You accepted the offer: ${offer.title}`
            : `You declined the offer: ${offer.title}`;
        state.messages.push({
          id: id("msg"),
          conversationId: offer.conversationId,
          from: "system",
          text,
          createdAt: now(),
        });
        touch(state, offer.conversationId, text);
      }
      write(state);
      return json(updated);
    },
  },
];

export const market: StubResource = {
  resource: "market",
  routes: marketRoutes.map((route) => ({ ...route, live: signedIn })),
};

/** Payouts stay sample until Stripe payouts to people are set up. */
export const samplePayouts: StubResource = {
  resource: "sample-payouts",
  routes: [
    {
      method: "GET",
      path: "/payouts",
      respond: () => json({ items: read().payouts }),
    },
  ],
};
