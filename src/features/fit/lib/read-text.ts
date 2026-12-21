// Simple reader: pulls fit facts and rules out of plain words without a
// model. Used when no model is available, and as a safety net to check the
// model's answer shape. Only clear phrasings are read; anything else is left.
import type { Schema } from "@/lib/api/index.ts";

export type FitRead = Schema<"FitRead">;
type Draft = Schema<"FitRuleDraft">;

const CURRENCY: Record<string, string> = {
  "£": "GBP",
  $: "USD",
  "€": "EUR",
  "₹": "INR",
};

function money(
  symbol: string | undefined,
  digits: string,
  suffix: string | undefined,
) {
  let value = Number(digits.replace(/,/g, ""));
  if (suffix?.toLowerCase() === "k") value *= 1000;
  if (suffix?.toLowerCase() === "m") value *= 1_000_000;
  return {
    amount: Math.round(value * 100),
    currency: CURRENCY[symbol ?? "£"] ?? "GBP",
  };
}

export function readFitText(input: string): FitRead {
  const text = ` ${input.toLowerCase().replace(/\s+/g, " ")} `;
  const facts: FitRead["facts"] = {};
  const rules: Draft[] = [];

  const name = input.match(
    /\b(?:[Ii] am|[Ii]'m|[Ii]m|[Mm]y name is|[Cc]all me)\s+([A-Z][a-z]+)\b/,
  );
  if (name?.[1] && !/^(A|An|The|Solo|Working|Student)$/.test(name[1]))
    facts.name = name[1];

  const age = text.match(
    /\b(\d{2})\s*(?:years? old|yo|y\/o)\b|\bage[d]?\s*(\d{2})\b|\bi'?m\s*(\d{2})\b/,
  );
  const ageValue = Number(age?.[1] ?? age?.[2] ?? age?.[3]);
  if (ageValue >= 13 && ageValue <= 120) facts.age = ageValue;

  if (/\b(student|at uni|university student|in college|studying)\b/.test(text))
    facts.role = "student";
  else if (
    /\b(founder|run (?:a|my) (?:business|company|shop|startup)|business owner|own (?:a|my) (?:business|company))\b/.test(
      text,
    )
  )
    facts.role = "business_owner";
  else if (
    /\b(developer|engineer|designer|freelancer|work as|working|employed|job|cto|manager)\b/.test(
      text,
    )
  )
    facts.role = "working";

  if (/\b(solo|alone|by myself|on my own|just me|no team)\b/.test(text))
    facts.teamSize = 1;
  const team = text.match(/\bteam of (\d+)|\b(\d+) of us\b/);
  if (team) facts.teamSize = Number(team[1] ?? team[2]);

  if (/\b(no company|not registered|no business)\b/.test(text))
    facts.hasCompany = false;
  else if (
    /\b(have a (?:registered )?company|registered company|my company|ltd|limited company)\b/.test(
      text,
    )
  )
    facts.hasCompany = true;

  const place = input.match(
    /\b(?:in|from|based in|live in|near)\s+([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?)/,
  );
  if (place?.[1] && !/^(AI|The|My)$/.test(place[1])) facts.city = place[1];

  if (/\bonline only|remote only|only online|only remote\b/.test(text))
    rules.push({ kind: "online_only", strength: "must" });
  else if (/\bprefer (?:online|remote)\b/.test(text))
    rules.push({ kind: "online_only", strength: "prefer" });

  const near = input.match(
    /\b(?:in person only (?:in|near)|only in person (?:in|near)|nothing in person outside)\s+([A-Z][a-zA-Z]+)/i,
  );
  if (near?.[1])
    rules.push({ kind: "near_me", text: near[1], strength: "must" });

  for (const m of text.matchAll(
    /\b(?:skip|no|avoid|not interested in|nothing (?:about|with))\s+([a-z][a-z0-9 -]{2,30}?)(?=[,.;]| and | or |\s$)/g,
  )) {
    const topic = m[1]?.trim();
    if (!topic || /^(team|company|business|age|online|remote)/.test(topic))
      continue;
    rules.push({ kind: "skip_topic", text: topic, strength: "must" });
  }

  const prize = text.match(
    /\b(?:prizes?|rewards?|pays?|worth)\s*(?:of\s*)?(?:over|above|at least|more than|min(?:imum)?)\s*([£$€₹])?\s*([\d,.]+)\s*([km])?/,
  );
  if (prize?.[2])
    rules.push({
      kind: "min_prize",
      amount: money(prize[1], prize[2], prize[3]),
      strength: "must",
    });

  const cost = text.match(
    /\b(?:budget|spend|cost)\s*(?:of\s*)?(?:under|below|less than|at most|max(?:imum)?|up to)?\s*([£$€₹])\s*([\d,.]+)\s*([km])?/,
  );
  if (cost?.[2])
    rules.push({
      kind: "max_cost",
      amount: money(cost[1], cost[2], cost[3]),
      strength: "must",
    });
  else if (/\b(free only|only free|no cost|zero budget)\b/.test(text))
    rules.push({
      kind: "max_cost",
      amount: { amount: 0, currency: "GBP" },
      strength: "must",
    });

  if (/\b(beginner|new to (?:this|coding|it)|just starting)\b/.test(text))
    rules.push({
      kind: "max_difficulty",
      difficulty: "beginner",
      strength: "prefer",
    });

  return { facts, rules, by: "simple-reader" };
}
