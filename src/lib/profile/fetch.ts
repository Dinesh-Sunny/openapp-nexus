// Public-page fetcher with an SSRF guard: only http(s), DNS-checked against
// private/loopback/link-local/metadata ranges before every connect and redirect.
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

export type PageFetchErrorCode =
  "blocked_url" | "url_unreachable" | "timeout" | "not_a_business";

export class PageFetchError extends Error {
  readonly code: PageFetchErrorCode;

  constructor(code: PageFetchErrorCode, message: string) {
    super(message);
    this.name = "PageFetchError";
    this.code = code;
  }
}

export const FETCH_TIMEOUT_MS = 10_000;
export const MAX_PAGE_BYTES = 1_500_000;
export const MAX_REDIRECTS = 5;

const USER_AGENT =
  "OpenappBot/0.1 (+https://openapp.ai; reads public business pages)";

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part))) {
    return false;
  }
  const [a = 0, b = 0] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

/** True for loopback, private, link-local, unique-local and mapped addresses. */
export function isBlockedAddress(raw: string): boolean {
  let ip = raw.trim().toLowerCase();
  if (ip.startsWith("[") && ip.endsWith("]")) ip = ip.slice(1, -1);
  const zone = ip.indexOf("%");
  if (zone >= 0) ip = ip.slice(0, zone);

  // IPv4-mapped IPv6, dotted or hex form.
  if (ip.startsWith("::ffff:")) {
    const rest = ip.slice(7);
    if (isIP(rest) === 4) return isBlockedAddress(rest);
    const hex = rest.split(":");
    if (hex.length === 2) {
      const hi = Number.parseInt(hex[0] ?? "", 16);
      const lo = Number.parseInt(hex[1] ?? "", 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        return isBlockedAddress(
          `${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`,
        );
      }
    }
    return true;
  }

  const version = isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) {
    if (ip === "::" || ip === "::1") return true;
    const first = Number.parseInt(ip.split(":")[0] || "0", 16);
    if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
    if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link local
    if (ip.startsWith("::") && isIP(ip.slice(2)) === 4) {
      return isBlockedAddress(ip.slice(2));
    }
    return false;
  }
  return false;
}

function parseHttpUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new PageFetchError("blocked_url", "That is not a valid web address.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new PageFetchError(
      "blocked_url",
      "Only http and https links can be read.",
    );
  }
  return url;
}

/** Rejects non-http(s) URLs and hosts that resolve to a private address. */
export async function assertPublicUrl(raw: string): Promise<URL> {
  const url = parseHttpUrl(raw);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (!host) {
    throw new PageFetchError("blocked_url", "That link has no host.");
  }
  if (isIP(host)) {
    if (isBlockedAddress(host)) {
      throw new PageFetchError(
        "blocked_url",
        "That address is private and cannot be read.",
      );
    }
    return url;
  }
  if (host === "localhost" || host.endsWith(".localhost")) {
    throw new PageFetchError(
      "blocked_url",
      "That address is private and cannot be read.",
    );
  }
  let addresses: { address: string }[];
  try {
    addresses = await lookup(host, { all: true });
  } catch {
    throw new PageFetchError(
      "url_unreachable",
      "We could not find that website.",
    );
  }
  if (addresses.length === 0) {
    throw new PageFetchError(
      "url_unreachable",
      "We could not find that website.",
    );
  }
  if (addresses.some((entry) => isBlockedAddress(entry.address))) {
    throw new PageFetchError(
      "blocked_url",
      "That address is private and cannot be read.",
    );
  }
  return url;
}

async function readCapped(
  response: Response,
  controller: AbortController,
): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < MAX_PAGE_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      const remaining = MAX_PAGE_BYTES - total;
      chunks.push(
        value.byteLength > remaining ? value.slice(0, remaining) : value,
      );
      total += value.byteLength;
    }
  } catch (error) {
    if (controller.signal.aborted) {
      throw new PageFetchError("timeout", "The site took too long to respond.");
    }
    throw error;
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  const merged = new Uint8Array(Math.min(total, MAX_PAGE_BYTES));
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(merged);
}

export interface FetchedPage {
  url: string;
  html: string;
  contentType: string;
}

/** Fetches one public HTML page, following up to MAX_REDIRECTS safely. */
export async function fetchPage(rawUrl: string): Promise<FetchedPage> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    let current = rawUrl;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      await assertPublicUrl(current);
      let response: Response;
      try {
        response = await fetch(current, {
          redirect: "manual",
          signal: controller.signal,
          headers: {
            "user-agent": USER_AGENT,
            accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
          },
        });
      } catch {
        if (controller.signal.aborted) {
          throw new PageFetchError(
            "timeout",
            "The site took too long to respond.",
          );
        }
        throw new PageFetchError(
          "url_unreachable",
          "We could not reach that website.",
        );
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        await response.body?.cancel().catch(() => undefined);
        if (!location || hop === MAX_REDIRECTS) {
          throw new PageFetchError(
            "url_unreachable",
            "That link redirects too many times.",
          );
        }
        current = new URL(location, current).toString();
        continue;
      }

      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw new PageFetchError(
          "url_unreachable",
          `That site responded with ${response.status}.`,
        );
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!/html|xml/i.test(contentType)) {
        await response.body?.cancel().catch(() => undefined);
        throw new PageFetchError(
          "not_a_business",
          "That link is not a web page we can read.",
        );
      }

      const html = await readCapped(response, controller);
      return { url: current, html, contentType };
    }
    throw new PageFetchError(
      "url_unreachable",
      "That link redirects too many times.",
    );
  } finally {
    clearTimeout(timer);
  }
}
