"use client";
// Pricing, from the canvas boards Pricing + TopUp (decided 18 Dec 2026):
// Free / Grow / Pro monthly credits, yearly = 2 months free, top-ups that
// never expire, a credit estimator, compare table and questions.
import { CheckIcon, CoinsIcon, LoaderIcon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PageHeader } from "@/components/page/PageHeader";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth/client";
import { refreshCredits, useCredits } from "@/lib/auth/use-credits";
import { cn } from "@/lib/utils";

type PlanId = "free" | "grow" | "pro";

const PLANS: {
  id: PlanId;
  name: string;
  for: string;
  monthly: number;
  yearly: number;
  credits: number;
  feats: string[];
}[] = [
  {
    id: "free",
    name: "Free",
    for: "Try it, no sign-in needed",
    monthly: 0,
    yearly: 0,
    credits: 50,
    feats: [
      "1,000 welcome credits when you sign in",
      "Up to 10 Goals",
      "Weekly check-in from your agents",
      "Explore every open event",
    ],
  },
  {
    id: "grow",
    name: "Grow",
    for: "For one person going after wins every week",
    monthly: 29,
    yearly: 290,
    credits: 600,
    feats: [
      "Everything in Free",
      "Up to 3 agent teams",
      "Agents check in every day",
      "Connect your tools",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    for: "For busy teams and several Spaces",
    monthly: 79,
    yearly: 790,
    credits: 2000,
    feats: [
      "Everything in Grow",
      "Unlimited agent teams",
      "Agents check in every hour",
      "3 team seats",
    ],
  },
];

// Typical charges; the real charge follows the AI work each one takes.
const COSTS: [string, string][] = [
  ["Ask the main agent a question", "under 0.1"],
  ["An agent runs one Task", "under 1"],
  ["Plan a Goal and build its agent team", "about 1"],
  ["A long Task with big files or many steps", "1 to 5"],
];

const COMPARE: [string, string, string, string][] = [
  ["Credits a month", "50", "600", "2,000"],
  ["Agent teams", "1", "3", "Unlimited"],
  ["Agents check in", "Weekly", "Daily", "Hourly"],
  ["Explore and match events", "✓", "✓", "✓"],
  ["Paid help (people's price + 10%)", "✓", "✓", "✓"],
  ["Connect your tools", "2", "All", "All"],
  ["Team seats", "1", "1", "3"],
];

const FAQ: [string, string][] = [
  [
    "What is a credit?",
    "A unit of agent work, like planning a Goal, running a Task or answering a question. The table above shows what each costs.",
  ],
  [
    "What happens if I run out?",
    "Your agents pause and tell you. Top up, wait for next month, or move up a plan. Nothing is charged without your yes.",
  ],
  [
    "Do plan credits roll over?",
    "Plan credits reset each month. Welcome and top-up credits never expire.",
  ],
  ["Can I cancel anytime?", "Yes. Your Goals and results stay yours."],
  [
    "Is my money safe?",
    "Stripe, a licensed payment partner, handles every payment. We never see your card number.",
  ],
  [
    'What does "keep your price for life" mean?',
    "Join during the beta and your plan price never goes up while you stay on it.",
  ],
];

const gbp = (n: number) =>
  n.toLocaleString("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  });

async function post(path: string, body?: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
    applied?: boolean;
    kind?: string;
  };
  return { ok: res.ok, status: res.status, ...data };
}

export function PricingPage() {
  const { data: session } = useSession();
  const credits = useCredits(Boolean(session));
  const [yearly, setYearly] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const router = useRouter();
  const params = useSearchParams();
  const paid = params.get("paid");
  const confirmed = useRef(false);

  useEffect(() => {
    if (!paid || !session || confirmed.current) return;
    confirmed.current = true;
    void post("/api/billing/confirm", { sessionId: paid }).then((r) => {
      setNote(
        r.ok
          ? r.kind === "top_up"
            ? "Payment done. Your credits are added."
            : "You're upgraded. Your plan credits are added."
          : (r.error ?? "We couldn't check that payment yet."),
      );
      refreshCredits();
      router.replace("/pricing");
    });
  }, [paid, session, router]);

  useEffect(() => {
    if (params.get("cancelled")) setNote("No payment taken.");
  }, [params]);

  async function buy(key: string, body: unknown) {
    if (!session) {
      setNote(
        "Sign in first (bottom left). New accounts get 1,000 free credits.",
      );
      return;
    }
    setBusy(key);
    const r = await post("/api/billing/checkout", body);
    if (r.ok && r.url) {
      window.location.assign(r.url);
      return;
    }
    setBusy(null);
    setNote(r.error ?? "Couldn't start the payment.");
  }

  async function manage() {
    setBusy("portal");
    const r = await post("/api/billing/portal");
    if (r.ok && r.url) {
      window.location.assign(r.url);
      return;
    }
    setBusy(null);
    setNote(r.error ?? "Couldn't open billing.");
  }

  const current: PlanId = credits?.plan ?? "free";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 py-8">
      <PageHeader
        title="Plans and credits"
        description="Credits run your agents. Start free, pay as you grow, cancel anytime."
        actions={
          credits ? (
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <CoinsIcon className="size-4" aria-hidden />
              {credits.balance.toLocaleString("en-GB")} credits ·{" "}
              {credits.planName}
            </span>
          ) : null
        }
      />

      {note ? (
        <p
          role="status"
          className="rounded-xl border bg-muted px-4 py-3 text-sm"
        >
          {note}
        </p>
      ) : null}

      <section aria-label="Plans" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <fieldset className="inline-flex rounded-full border p-1">
            <legend className="sr-only">Billing</legend>
            {[false, true].map((y) => (
              <button
                key={String(y)}
                type="button"
                aria-pressed={yearly === y}
                onClick={() => setYearly(y)}
                className={cn(
                  "h-11 rounded-full px-4 text-sm",
                  yearly === y
                    ? "bg-primary font-medium text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {y ? "Yearly · 2 months free" : "Monthly"}
              </button>
            ))}
          </fieldset>
          <span className="rounded-full border border-dashed px-3 py-1 text-sm">
            Open beta: join now and keep your price for life.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLANS.map((p) => {
            const hl = p.id === "grow";
            const isCurrent = Boolean(credits) && current === p.id;
            const price = yearly ? p.yearly / 12 : p.monthly;
            return (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col gap-3 rounded-2xl border p-6",
                  hl && "border-2 border-primary",
                )}
              >
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold">{p.name}</h2>
                  {isCurrent ? (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
                      Your plan
                    </span>
                  ) : hl ? (
                    <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                      Most picked
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-muted-foreground">{p.for}</p>
                <p className="flex items-baseline gap-1">
                  <span className="text-4xl font-semibold">{gbp(price)}</span>
                  {p.monthly ? (
                    <span className="text-sm text-muted-foreground">
                      /month
                    </span>
                  ) : null}
                </p>
                <p className="min-h-5 text-xs text-muted-foreground">
                  {p.monthly === 0
                    ? "No card needed"
                    : yearly
                      ? `${gbp(p.yearly)} billed yearly · incl. VAT`
                      : "Billed monthly · incl. VAT"}
                </p>
                {p.id === "free" ? (
                  <Button variant="outline" className="h-11" disabled>
                    {isCurrent ? "Your plan" : "Included"}
                  </Button>
                ) : isCurrent ? (
                  <Button
                    variant="outline"
                    className="h-11"
                    disabled={busy !== null}
                    onClick={manage}
                  >
                    Manage plan
                  </Button>
                ) : (
                  <Button
                    variant={hl ? "default" : "outline"}
                    className="h-11"
                    disabled={busy !== null}
                    onClick={() =>
                      buy(p.id, { kind: "plan", plan: p.id, yearly })
                    }
                  >
                    {busy === p.id ? (
                      <LoaderIcon className="size-4 animate-spin" aria-hidden />
                    ) : null}
                    {current === "pro" && p.id === "grow"
                      ? "Switch to Grow"
                      : `Start ${p.name}`}
                  </Button>
                )}
                <p className="mt-1 text-sm font-medium">
                  {p.credits.toLocaleString("en-GB")} credits a month
                </p>
                <ul className="flex flex-col gap-2 text-sm">
                  {p.feats.map((f) => (
                    <li key={f} className="flex gap-2">
                      <CheckIcon
                        className="mt-0.5 size-4 shrink-0 text-primary"
                        aria-hidden
                      />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4">
          <div>
            <p className="font-medium">Agencies and bigger teams</p>
            <p className="text-sm text-muted-foreground">
              Every client in one place, shared credits, your branding on
              reports.
            </p>
          </div>
          <Button
            variant="outline"
            className="h-11"
            nativeButton={false}
            render={
              <a href="mailto:hello@openapp.ai?subject=Openapp%20for%20teams" />
            }
          >
            Talk to us
          </Button>
        </div>
      </section>

      <section
        id="top-up"
        aria-label="Top up"
        className="flex scroll-mt-6 flex-col gap-4"
      >
        <div>
          <h2 className="text-2xl font-semibold">Top up credits</h2>
          <p className="text-sm text-muted-foreground">
            Any plan. Top-up credits never expire.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(
            [
              ["t250", 250, 10],
              ["t600", 600, 20],
            ] as const
          ).map(([id, n, pounds]) => (
            <div
              key={id}
              className="flex items-center justify-between gap-3 rounded-2xl border p-5"
            >
              <div>
                <p className="text-lg font-semibold">
                  {n.toLocaleString("en-GB")} credits
                </p>
                <p className="text-sm text-muted-foreground">
                  {gbp(pounds)} all in, incl. VAT · about{" "}
                  {(n * 2).toLocaleString("en-GB")} Task runs
                </p>
              </div>
              <Button
                className="h-11"
                variant="outline"
                disabled={busy !== null}
                onClick={() => buy(id, { kind: "top_up", pack: id })}
              >
                {busy === id ? (
                  <LoaderIcon className="size-4 animate-spin" aria-hidden />
                ) : null}
                Buy {gbp(pounds)}
              </Button>
            </div>
          ))}
        </div>
      </section>

      <Estimator />

      <section
        aria-label="What credits pay for"
        className="flex flex-col gap-4"
      >
        <h2 className="text-2xl font-semibold">What credits pay for</h2>
        <div className="overflow-hidden rounded-2xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Agent work</th>
                <th className="px-4 py-3 text-right font-medium">Credits</th>
              </tr>
            </thead>
            <tbody>
              {COSTS.map(([a, b]) => (
                <tr key={a} className="border-t">
                  <td className="px-4 py-3">{a}</td>
                  <td className="px-4 py-3 text-right font-medium">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted-foreground">
          You only pay for the AI work your agents actually do, to a fraction of
          a credit: a quick answer costs far less than a long Task. Work that
          fails costs nothing. Paid help from people costs what they charge,
          plus 10%, and you say yes first.
        </p>
      </section>

      <section aria-label="Compare plans" className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold">Compare plans</h2>
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-xl text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="px-4 py-3">
                  <span className="sr-only">Feature</span>
                </th>
                <th className="px-4 py-3 font-medium">Free</th>
                <th className="px-4 py-3 font-medium">Grow</th>
                <th className="px-4 py-3 font-medium">Pro</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([a, b, c, d]) => (
                <tr key={a} className="border-t">
                  <th scope="row" className="px-4 py-3 text-left font-medium">
                    {a}
                  </th>
                  <td className="px-4 py-3">{b}</td>
                  <td className="px-4 py-3">{c}</td>
                  <td className="px-4 py-3">{d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section
        aria-label="No surprises"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {[
          ["Set a monthly cap", "Agents pause before they go over it."],
          ["A heads-up at 80%", "In the app, next to your credits."],
          ["Plan credits reset monthly", "Top-up credits never expire."],
          ["Top up anytime", "250 credits for £10 incl. VAT."],
        ].map(([t, d]) => (
          <div key={t} className="flex flex-col gap-1 rounded-2xl border p-4">
            <p className="font-medium">{t}</p>
            <p className="text-sm text-muted-foreground">{d}</p>
          </div>
        ))}
      </section>

      <section aria-label="Questions" className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold">Questions</h2>
        {FAQ.map(([q, a]) => (
          <details key={q} className="border-t py-4">
            <summary className="flex min-h-11 cursor-pointer items-center font-medium">
              {q}
            </summary>
            <p className="mt-2 text-sm text-muted-foreground">{a}</p>
          </details>
        ))}
      </section>

      {!session ? (
        <p className="pb-6 text-center text-sm text-muted-foreground">
          Sign in from the bottom left to start. No card needed for Free.
        </p>
      ) : (
        <div className="pb-6 text-center">
          <Button
            variant="ghost"
            className="h-11"
            disabled={busy !== null}
            onClick={manage}
          >
            Invoices and billing
          </Button>
        </div>
      )}
    </div>
  );
}

function Estimator() {
  const [goals, setGoals] = useState(2);
  const [tasks, setTasks] = useState(20);
  const [asks, setAsks] = useState(30);
  const total = Math.ceil(goals * 1 + tasks * 0.5 + asks * 0.05);
  const fit =
    total <= 50
      ? "Free fits you"
      : total <= 600
        ? "Grow fits you"
        : total <= 2000
          ? "Pro fits you"
          : "Pro plus top-ups, or talk to us";
  const sliders: [string, number, number, number, (n: number) => void][] = [
    ["New Goals a month", goals, 0, 10, setGoals],
    ["Tasks your agents run a month", tasks, 0, 200, setTasks],
    ["Questions to the main agent a month", asks, 0, 200, setAsks],
  ];
  return (
    <section aria-label="Credit estimator" className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">How many credits will you use?</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        <div className="flex flex-col gap-6 rounded-2xl border p-5 md:col-span-3">
          {sliders.map(([label, value, min, max, set]) => (
            <label key={label} className="flex flex-col gap-2">
              <span className="flex justify-between text-sm">
                {label}
                <b>{value}</b>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                step={max > 20 ? 5 : 1}
                value={value}
                onChange={(e) => set(Number(e.target.value))}
                className="h-11 w-full accent-primary"
              />
            </label>
          ))}
        </div>
        <div className="flex flex-col justify-center gap-1 rounded-2xl border-2 border-primary p-5 md:col-span-2">
          <p className="text-sm text-muted-foreground">You'd use about</p>
          <p className="text-4xl font-semibold">
            {total.toLocaleString("en-GB")} credits
          </p>
          <p className="text-sm text-muted-foreground">a month</p>
          <p className="mt-2 text-lg font-medium">{fit}</p>
        </div>
      </div>
    </section>
  );
}
