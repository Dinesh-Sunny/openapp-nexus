// Turns a fetched HTML page into readable text for the profile prompt.
import { PageFetchError } from "./fetch.ts";

export const MAX_PROMPT_CHARS = 40_000;
const MIN_READABLE_CHARS = 120;

export interface ExtractedPage {
  title: string;
  description: string;
  text: string;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  pound: "£",
  euro: "€",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  hellip: "…",
};

export function decodeEntities(input: string): string {
  return input.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (match, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        const code = Number.parseInt(entity.slice(2), 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      if (entity.startsWith("#")) {
        const code = Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : match;
      }
      return NAMED_ENTITIES[entity.toLowerCase()] ?? match;
    },
  );
}

function metaContent(html: string, name: string): string {
  const tagPattern = /<meta\b[^>]*>/gi;
  for (const match of html.matchAll(tagPattern)) {
    const tag = match[0];
    const nameMatch = tag.match(/\bname\s*=\s*["']?([^"'\s>]+)/i);
    if (!nameMatch || nameMatch[1]?.toLowerCase() !== name) continue;
    const contentMatch = tag.match(
      /\bcontent\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i,
    );
    const value = contentMatch?.[2] ?? contentMatch?.[3] ?? contentMatch?.[4];
    if (value) return decodeEntities(value).trim();
  }
  return "";
}

function collapse(input: string): string {
  return input
    .replace(/[ \t\f\v\u00a0]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Extracts title, meta description and visible text, capped for the prompt. */
export function extractPage(html: string): ExtractedPage {
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = collapse(decodeEntities(titleMatch?.[1] ?? ""));
  const description = metaContent(html, "description");

  const body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(
      /<(script|style|noscript|svg|template|iframe)\b[^>]*>[\s\S]*?<\/\1>/gi,
      " ",
    )
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, " ")
    .replace(
      /<\/?(h[1-6]|p|div|section|article|header|footer|main|nav|li|ul|ol|tr|td|th|br|blockquote|figure|figcaption)\b[^>]*>/gi,
      "\n",
    )
    .replace(/<[^>]+>/g, " ");
  const visible = collapse(decodeEntities(body));

  const parts = [title, description, visible].filter(Boolean);
  const text = parts.join("\n\n").slice(0, MAX_PROMPT_CHARS);
  if (visible.length < MIN_READABLE_CHARS) {
    throw new PageFetchError(
      "not_a_business",
      "That page has too little text to be a business profile.",
    );
  }
  return { title, description, text };
}
