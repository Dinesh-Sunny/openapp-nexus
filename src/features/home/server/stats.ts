// Real numbers for the home hero, from the same data Explore shows.
import { loadOpportunities } from "../../explore/server/store.ts";
import { toGbp } from "../../fit/lib/eligibility.ts";

export type ClosingItem = {
  id: string;
  title: string;
  host?: string;
  deadline: string;
  value?: { amount: number; currency: string };
};

export type HomeStats = {
  open: number;
  streams: number;
  closingThisWeek: number;
  /** The three richest competition prizes closing in the next 14 days. */
  closing: ClosingItem[];
};

export async function homeStats(now = new Date()): Promise<HomeStats> {
  const today = now.toISOString().slice(0, 10);
  const week = new Date(now.getTime() + 7 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const fortnight = new Date(now.getTime() + 14 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  const all = await loadOpportunities().catch(() => []);
  const open = all.filter((o) => !o.deadline || o.deadline >= today);
  const dated = open.filter((o) => o.deadline && !o.stream);
  // Prizes people can actually win first (not grant ceilings), richest first.
  const soon = dated.filter(
    (o) => (o.deadline as string) <= fortnight && o.value,
  );
  const winnable = soon.filter(
    (o) => o.category === "Hackathons and competitions",
  );
  const closing = (winnable.length >= 3 ? winnable : soon)
    .sort((a, b) => toGbp(b.value) - toGbp(a.value))
    .slice(0, 3)
    .map((o) => ({
      id: o.id,
      title: o.title,
      ...(o.host ? { host: o.host.split("\n")[0] } : {}),
      deadline: o.deadline as string,
      ...(o.value ? { value: o.value } : {}),
    }));
  return {
    open: open.length,
    streams: open.filter((o) => o.stream).length,
    closingThisWeek: dated.filter((o) => (o.deadline as string) <= week).length,
    closing,
  };
}
