// Deterministic local stand-in used only when the Fireworks plan rejects the
// embeddings or rerank endpoint (403 FORBIDDEN). Keeps the demo and tests
// working with the same shapes; with a key that includes those endpoints both
// paths use Fireworks. Not a semantic model: hashed bag-of-words + term overlap.
const TOKEN = /[a-z0-9]+/g;

const STOP = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "that",
  "the",
  "to",
  "with",
]);

function tokens(text: string): string[] {
  return (text.toLowerCase().match(TOKEN) ?? []).filter(
    (token) => !STOP.has(token),
  );
}

function fnv1a(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function localEmbed(text: string, dimensions: number): number[] {
  const vector = new Float64Array(dimensions);
  for (const token of tokens(text)) {
    const index = fnv1a(token) % dimensions;
    const sign = fnv1a(`s:${token}`) & 1 ? -1 : 1;
    vector[index] = (vector[index] ?? 0) + sign;
  }
  let norm = 0;
  for (const value of vector) norm += value * value;
  norm = Math.sqrt(norm) || 1;
  return Array.from(vector, (value) => Math.round((value / norm) * 1_000_000));
}

export interface RankedDocument {
  index: number;
  score: number;
}

export function localRerank(
  query: string,
  documents: string[],
): RankedDocument[] {
  const queryTokens = new Set(tokens(query));
  return documents
    .map((document, index) => {
      const documentTokens = new Set(tokens(document));
      let matched = 0;
      for (const token of queryTokens) {
        if (documentTokens.has(token)) matched++;
      }
      const score =
        queryTokens.size === 0
          ? 0
          : Math.round((matched / queryTokens.size) * 10_000) / 10_000;
      return { index, score };
    })
    .sort(
      (left, right) => right.score - left.score || left.index - right.index,
    );
}
