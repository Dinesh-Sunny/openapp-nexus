// Pure ordering of rerank results back onto candidates (functional core).
export interface RerankResult {
  index: number;
  score: number;
}

export function orderByRerank<T extends { id: string }>(
  candidates: T[],
  reranked: RerankResult[],
  limit: number,
): (T & { matchScore: number })[] {
  return reranked
    .map((entry) => {
      const candidate = candidates[entry.index];
      return candidate ? { ...candidate, matchScore: entry.score } : null;
    })
    .filter((item): item is T & { matchScore: number } => item !== null)
    .slice(0, limit);
}
