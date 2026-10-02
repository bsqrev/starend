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

/** Eight 16-bit groups of an IPv6 address (handles "::" and a dotted IPv4 tail), or null if it is not one. */
export function parseIpv6(text: string): number[] | null {
  let value = text.toLowerCase().replace(/^\[|\]$/g, "").replace(/%.*$/, "");
  const tail = value.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (tail) {
    const v4 = ipv4Parts(tail[1]!);
    if (!v4) return null;
    value = value.slice(0, -tail[1]!.length) + ((v4[0]! << 8) | v4[1]!).toString(16) + ":" + ((v4[2]! << 8) | v4[3]!).toString(16);
  }
  const halves = value.split("::");
  if (halves.length > 2) return null;
  const toGroups = (part: string) => (part === "" ? [] : part.split(":"));
  const head = toGroups(halves[0]!);
  const rest = halves.length === 2 ? toGroups(halves[1]!) : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 2 ? missing < 1 : missing !== 0) return null;
  const groups = [...head, ...Array(halves.length === 2 ? missing : 0).fill("0"), ...rest];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.map((g) => parseInt(g, 16));
}

/** The IPv4 address held in two 16-bit groups. */
const v4From = (high: number, low: number) => `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`;

/**
 * True for anything that is not a routable public address. Unknown formats count as not public. IPv6 is parsed
 * properly, because the URL parser rewrites "[::ffff:127.0.0.1]" to the hex form "[::ffff:7f00:1]", and an IPv4
 * address can ride inside IPv4-mapped, IPv4-compatible, NAT64 (64:ff9b::/96) and 6to4 (2002::/16) addresses.
 */
export function isNonPublicIp(ip: string): boolean {
  const v4 = ipv4Parts(ip);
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
  const g = parseIpv6(ip);
  if (!g) return true;
  const [g0, g1, g2, g3, g4, g5, g6, g7] = g as [number, number, number, number, number, number, number, number];
  const first96Zero = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0;
  if (first96Zero && g5 === 0 && g6 === 0 && (g7 === 0 || g7 === 1)) return true; // :: and ::1
  if (first96Zero && (g5 === 0xffff || g5 === 0)) return isNonPublicIp(v4From(g6, g7)); // IPv4-mapped and IPv4-compatible
  if (g0 === 0x64 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) return isNonPublicIp(v4From(g6, g7)); // NAT64
  if (g0 === 0x2002) return isNonPublicIp(v4From(g1, g2)); // 6to4
  if (g0 === 0x2001 && g1 === 0) return true; // Teredo tunnels
  if (g0 === 0x2001 && g1 === 0xdb8) return true; // documentation range
  return (g0 & 0xfe00) === 0xfc00 || (g0 & 0xffc0) === 0xfe80 || (g0 & 0xff00) === 0xff00; // unique local, link-local, multicast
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
