// Real Explore categories for the home page: each category with its open
// opportunities, the wins we track and its top subcategories, from the same
// data Explore shows. Links land on /trends?category=<name>.
import {
  loadLiveTrends,
  loadOpportunities,
} from "../../explore/server/store.ts";

export type HomeSubcategory = {
  name: string;
  open: number;
  wins: number;
};

export type HomeCategory = {
  name: string;
  open: number;
  wins: number;
  subcategories: string[];
  /** Each subcategory with its own live numbers. */
  subs: HomeSubcategory[];
};

export async function homeCategories(
  now = new Date(),
): Promise<HomeCategory[]> {
  const today = now.toISOString().slice(0, 10);
  const [trends, opps] = await Promise.all([
    loadLiveTrends().catch(() => []),
    loadOpportunities().catch(() => []),
  ]);
  const byTrend = new Map<string, string>();
  const subByTrend = new Map<string, HomeSubcategory>();
  const cats = new Map<string, HomeCategory>();
  for (const t of trends) {
    if (!t.category) continue;
    byTrend.set(t.id, t.category);
    const c = cats.get(t.category) ?? {
      name: t.category,
      open: 0,
      wins: 0,
      subcategories: [],
      subs: [],
    };
    c.wins += t.winCount ?? 0;
    if (t.subcategory && !c.subcategories.includes(t.subcategory))
      c.subcategories.push(t.subcategory);
    if (t.subcategory) {
      let sub = c.subs.find((x) => x.name === t.subcategory);
      if (!sub) {
        sub = { name: t.subcategory, open: 0, wins: 0 };
        c.subs.push(sub);
      }
      sub.wins += t.winCount ?? 0;
      subByTrend.set(t.id, sub);
    }
    cats.set(t.category, c);
  }
  for (const o of opps) {
    const cat = o.trendId ? byTrend.get(o.trendId) : undefined;
    if (!cat) continue;
    const live = !o.deadline || o.deadline >= today;
    const c = cats.get(cat);
    if (c && live) c.open += 1;
    const sub = o.trendId ? subByTrend.get(o.trendId) : undefined;
    if (sub && live) sub.open += 1;
  }
  return [...cats.values()].sort((a, b) => b.open + b.wins - (a.open + a.wins));
}
