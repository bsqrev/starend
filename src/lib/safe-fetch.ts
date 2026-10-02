// Server-side fetches of admin-supplied URLs must never reach private networks (SSRF): the cloud
// metadata address, localhost, an office router. Only relative imports besides node built-ins: this
// file is compiled into the plain-node test build.
import { lookup as dnsLookup } from "node:dns/promises";

export class PrivateTargetError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PrivateTargetError";
  }
}

const MAX_REDIRECTS = 5;

function ipv4Parts(ip: string): number[] | null {
  const parts = ip.split(".").map(Number);
  return parts.length === 4 && parts.every((p) => Number.isInteger(p) && p >= 0 && p <= 255) ? parts : null;
}

/** True for anything that is not a routable public address. Unknown formats count as not public. */
export function isNonPublicIp(ip: string): boolean {
  const value = ip.toLowerCase().replace(/^\[|\]$/g, "");
  const mapped = value.startsWith("::ffff:") ? value.slice(7) : null;
  if (mapped && ipv4Parts(mapped)) return isNonPublicIp(mapped);

  const v4 = ipv4Parts(value);
  if (v4) {
    const [a, b, c] = v4 as [number, number, number, number];
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 0 && c === 0) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  if (value.includes(":")) {
    return value === "::" || value === "::1" || /^f[cd]/.test(value) || /^fe[89ab]/.test(value) || value.startsWith("ff");
  }
  return true;
}

/** Names that only ever mean "inside a network". The DNS check below catches everything else. */
export function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (ipv4Parts(host) || host.includes(":")) return false; // literal IPs go through isNonPublicIp
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".lan") ||
    !host.includes(".") // single-label names resolve through the host's search domains
  );
}

export type FetchDeps = {
  lookup?: (hostname: string) => Promise<Array<{ address: string; family: number }>>;
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
  /** Local development only: lets the guard pass loopback and private targets. */
  allowPrivate?: boolean;
};

async function assertPublic(url: URL, deps: FetchDeps) {
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new PrivateTargetError("Only http and https links are checked");
  if (deps.allowPrivate) return;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isBlockedHostname(host)) throw new PrivateTargetError("Not checked: that address is on a private network");
  const resolve = deps.lookup ?? ((name: string) => dnsLookup(name, { all: true }));
  const addresses = ipv4Parts(host) || host.includes(":") ? [{ address: host, family: 0 }] : await resolve(host);
  if (addresses.length === 0 || addresses.some((entry) => isNonPublicIp(entry.address))) {
    throw new PrivateTargetError("Not checked: that address is on a private network");
  }
}

/**
 * fetch() that checks the target before the request and again before every redirect hop, so a public
 * page cannot bounce the server to an internal address. Redirects are followed by hand.
 * (A DNS answer can still change between this check and the connection; the checks narrow the window
 * to a rebinding attack against one admin-triggered request, and the response body is never returned.)
 */
export async function guardedFetch(rawUrl: string, init: RequestInit = {}, deps: FetchDeps = {}): Promise<Response> {
  const doFetch = deps.fetch ?? ((url: string, options: RequestInit) => fetch(url, options));
  let current: URL;
  try {
    current = new URL(rawUrl);
  } catch {
    throw new PrivateTargetError("Not a valid link");
  }
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublic(current, deps);
    const res = await doFetch(current.href, { ...init, redirect: "manual" });
    const location = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
    if (!location) return res;
    await res.body?.cancel();
    current = new URL(location, current);
  }
  throw new Error("Too many redirects");
}

/** The first `max` bytes of a response body as text, without buffering a huge page. */
export async function readCapped(res: Response, max: number): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < max) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel().catch(() => undefined);
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, max));
}
