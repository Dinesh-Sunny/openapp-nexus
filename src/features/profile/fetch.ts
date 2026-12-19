// Public-page fetcher with an SSRF guard: only http(s), every hop's host is
// resolved and checked with ipaddr.js, and the validated address is pinned for
// the actual connection (no second DNS lookup, so no rebinding window).
import { lookup as dnsLookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";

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

export type Resolver = (
  hostname: string,
) => Promise<{ address: string; family: number }[]>;

const defaultResolver: Resolver = (hostname) =>
  dnsLookup(hostname, { all: true });

/** True unless the address is global unicast after unmapping IPv4-in-IPv6. */
export function isBlockedAddress(raw: string): boolean {
  let ip = raw.trim().toLowerCase();
  if (ip.startsWith("[") && ip.endsWith("]")) ip = ip.slice(1, -1);
  const zone = ip.indexOf("%");
  if (zone >= 0) ip = ip.slice(0, zone);

  let parsed: ipaddr.IPv4 | ipaddr.IPv6;
  try {
    parsed = ipaddr.parse(ip);
  } catch {
    return true;
  }
  if (parsed.kind() === "ipv4") return parsed.range() !== "unicast";

  const v6 = parsed as ipaddr.IPv6;
  if (v6.isIPv4MappedAddress()) {
    return v6.toIPv4Address().range() !== "unicast";
  }
  if (v6.range() !== "unicast") return true;
  // IPv4-compatible ::a.b.c.d embeds an IPv4 address; check that instead.
  const parts = v6.parts;
  if (parts.slice(0, 6).every((part) => part === 0)) {
    const embedded = new ipaddr.IPv4([
      (parts[6] ?? 0) >> 8,
      (parts[6] ?? 0) & 255,
      (parts[7] ?? 0) >> 8,
      (parts[7] ?? 0) & 255,
    ]);
    return embedded.range() !== "unicast";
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

export async function resolvePublicHost(
  hostname: string,
  resolver: Resolver = defaultResolver,
): Promise<{ address: string; family: number }[]> {
  const host = hostname.replace(/^\[|\]$/g, "");
  if (!host) {
    throw new PageFetchError("blocked_url", "That link has no host.");
  }
  const literalFamily = isIP(host);
  if (literalFamily) {
    if (isBlockedAddress(host)) {
      throw new PageFetchError(
        "blocked_url",
        "That address is private and cannot be read.",
      );
    }
    return [{ address: host, family: literalFamily }];
  }
  if (host === "localhost" || host.endsWith(".localhost")) {
    throw new PageFetchError(
      "blocked_url",
      "That address is private and cannot be read.",
    );
  }
  let addresses: { address: string; family: number }[];
  try {
    addresses = await resolver(host);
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
  return addresses;
}

/** Rejects non-http(s) URLs and hosts that resolve to a private address. */
export async function assertPublicUrl(
  raw: string,
  resolver: Resolver = defaultResolver,
): Promise<URL> {
  const url = parseHttpUrl(raw);
  await resolvePublicHost(url.hostname, resolver);
  return url;
}

type NodeLookup = (
  hostname: string,
  options: { all?: boolean; family?: number },
  callback: (
    error: NodeJS.ErrnoException | null,
    address: string | { address: string; family: number }[],
    family?: number,
  ) => void,
) => void;

/**
 * `lookup` for http(s).request: resolves and validates at connect time and
 * hands Node the exact validated address, so a second lookup cannot rebind.
 */
export function createSafeLookup(
  resolver: Resolver = defaultResolver,
): NodeLookup {
  return (hostname, options, callback) => {
    resolvePublicHost(hostname, resolver)
      .then((addresses) => {
        if (options.all) {
          callback(null, addresses);
          return;
        }
        const first = addresses[0];
        if (!first) {
          callback(
            new PageFetchError(
              "url_unreachable",
              "We could not find that website.",
            ),
            "",
          );
          return;
        }
        callback(null, first.address, first.family);
      })
      .catch((error: unknown) => {
        callback(error as NodeJS.ErrnoException, "");
      });
  };
}

interface HopResponse {
  status: number;
  headers: http.IncomingHttpHeaders;
  stream: http.IncomingMessage;
}

function requestOnce(
  url: URL,
  resolver: Resolver,
  controller: AbortController,
): Promise<HopResponse> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const request = lib.request(
      url,
      {
        method: "GET",
        headers: {
          "user-agent": USER_AGENT,
          accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
        },
        lookup: createSafeLookup(resolver) as never,
        signal: controller.signal,
      },
      (stream) => {
        resolve({
          status: stream.statusCode ?? 0,
          headers: stream.headers,
          stream,
        });
      },
    );
    request.on("error", reject);
    request.end();
  });
}

async function readCapped(
  stream: http.IncomingMessage,
  controller: AbortController,
): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    for await (const chunk of stream) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      const remaining = MAX_PAGE_BYTES - total;
      if (remaining <= 0) break;
      const piece =
        buffer.byteLength > remaining ? buffer.subarray(0, remaining) : buffer;
      chunks.push(piece);
      total += piece.byteLength;
      if (total >= MAX_PAGE_BYTES) {
        stream.destroy();
        break;
      }
    }
  } catch (error) {
    if (controller.signal.aborted) {
      throw new PageFetchError("timeout", "The site took too long to respond.");
    }
    throw error;
  }
  return Buffer.concat(chunks).toString("utf8");
}

export interface FetchPageOptions {
  resolver?: Resolver;
}

export interface FetchedPage {
  url: string;
  html: string;
  contentType: string;
}

/** Fetches one public HTML page, checking and pinning every redirect hop. */
export async function fetchPage(
  rawUrl: string,
  options: FetchPageOptions = {},
): Promise<FetchedPage> {
  const resolver = options.resolver ?? defaultResolver;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    let current = rawUrl;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const url = await assertPublicUrl(current, resolver);
      let response: HopResponse;
      try {
        response = await requestOnce(url, resolver, controller);
      } catch (error) {
        if (controller.signal.aborted) {
          throw new PageFetchError(
            "timeout",
            "The site took too long to respond.",
          );
        }
        if (error instanceof PageFetchError) throw error;
        throw new PageFetchError(
          "url_unreachable",
          "We could not reach that website.",
        );
      }

      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.location;
        response.stream.destroy();
        if (!location || hop === MAX_REDIRECTS) {
          throw new PageFetchError(
            "url_unreachable",
            "That link redirects too many times.",
          );
        }
        current = new URL(location, url).toString();
        continue;
      }

      if (response.status < 200 || response.status >= 300) {
        response.stream.destroy();
        throw new PageFetchError(
          "url_unreachable",
          `That site responded with ${response.status}.`,
        );
      }

      const contentType = String(response.headers["content-type"] ?? "");
      if (!/html|xml/i.test(contentType)) {
        response.stream.destroy();
        throw new PageFetchError(
          "not_a_business",
          "That link is not a web page we can read.",
        );
      }

      const html = await readCapped(response.stream, controller);
      return { url: url.toString(), html, contentType };
    }
    throw new PageFetchError(
      "url_unreachable",
      "That link redirects too many times.",
    );
  } finally {
    clearTimeout(timer);
  }
}
