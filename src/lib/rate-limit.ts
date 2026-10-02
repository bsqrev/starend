// The pure half of rate limiting. Only relative imports: this file is compiled into the plain-node test build.
import { parseIpv6 } from "./safe-fetch";
// The database half is rate-limit.server.ts.

type HeaderReader = { get(name: string): string | null };

type Client = { /** The address itself, for records. */ address: string; /** What a limit counts: the address, or the /64 for IPv6. */ bucket: string };

const OCTET = /^(0|[1-9]\d{0,2})$/;

/** One candidate from a header value: port, brackets and zone removed. IPv4 has exactly one spelling; IPv4-mapped IPv6 is its IPv4. */
function parseClient(raw: string | null | undefined): Client | null {
  let value = raw?.trim() ?? "";
  if (!value || value.length > 64) return null;
  const bracketed = value.match(/^\[([^\]]+)\](?::\d+)?$/);
  if (bracketed) value = bracketed[1]!;
  else if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(value)) value = value.replace(/:\d+$/, "");
  value = value.replace(/%.*$/, "");
  if (/^[\d.]+$/.test(value)) {
    const parts = value.split(".");
    return parts.length === 4 && parts.every((part) => OCTET.test(part) && Number(part) <= 255) ? { address: value, bucket: value } : null;
  }
  if (!value.includes(":")) return null;
  const g = parseIpv6(value);
  if (!g) return null;
  if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0xffff) {
    const v4 = `${g[6]! >> 8}.${g[6]! & 255}.${g[7]! >> 8}.${g[7]! & 255}`;
    return { address: v4, bucket: v4 };
  }
  // A household or office gets a whole /64, so rotating the host part of an address does not dodge a limit.
  return { address: g.map((group) => group.toString(16)).join(":"), bucket: g.slice(0, 4).map((group) => group.toString(16)).join(":") };
}

function client(headers: HeaderReader): Client | null {
  return parseClient(headers.get("x-forwarded-for")?.split(",")[0]) ?? parseClient(headers.get("x-real-ip"));
}

/** What a limit counts for this client (see `parseClient`), or "unknown". */
export function requestIp(headers: HeaderReader): string {
  return client(headers)?.bucket ?? "unknown";
}

/** The client's address as reported by the host, for records such as the audit trail; null when there is none. */
export function clientAddress(headers: HeaderReader): string | null {
  return client(headers)?.address ?? null;
}

/** One counter row per (name, who, fixed window). */
export function bucketKey(name: string, who: string, windowMs: number, now: number): string {
  return `app:${name}:${who}:${Math.floor(now / windowMs)}`;
}

export function retryAfterSeconds(windowMs: number, now: number): number {
  return Math.max(1, Math.ceil((windowMs - (now % windowMs)) / 1000));
}

/**
 * The paths Better Auth limits with their own rule, used by auth.ts as its `customRules` and below to decide which
 * paths keep their own counter. One list, so adding a rule cannot leave its path folded into the shared counter.
 */
export const AUTH_RULES = {
  "/sign-in/email": { window: 60, max: 5 },
  "/change-password": { window: 60, max: 5 },
};
const OWN_RULE_PATHS = new Set(Object.keys(AUTH_RULES));

/**
 * Better Auth's limiter key is "<address>|<path>" for any request, including paths that do not exist, so used
 * as is a caller could create a counter row per made-up path. Paths without their own rule are folded into one
 * "<address>|*" counter, and the address part is capped in length.
 */
export function authLimiterWho(key: string): string {
  const cut = key.indexOf("|");
  const address = (cut === -1 ? key : key.slice(0, cut)).slice(0, 64);
  const path = cut === -1 ? "" : key.slice(cut + 1);
  return OWN_RULE_PATHS.has(path) ? `${address}|${path}` : `${address}|*`;
}
