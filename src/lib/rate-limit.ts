// The pure half of rate limiting. Only relative imports: this file is compiled into the plain-node test build.
import { parseIpv6 } from "./safe-fetch";
// The database half is rate-limit.server.ts.

type HeaderReader = { get(name: string): string | null };

/** One candidate address from a header value: port, brackets and zone removed; IPv6 reduced to its /64. */
function normalise(raw: string | null | undefined): string | null {
  let value = raw?.trim() ?? "";
  if (!value || value.length > 64) return null;
  const bracketed = value.match(/^\[([^\]]+)\](?::\d+)?$/);
  if (bracketed) value = bracketed[1]!;
  else if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(value)) value = value.replace(/:\d+$/, "");
  value = value.replace(/%.*$/, "");
  if (/^\d+\.\d+\.\d+\.\d+$/.test(value)) return value.split(".").every((part) => Number(part) <= 255) ? value : null;
  if (!value.includes(":")) return null;
  const groups = parseIpv6(value);
  // A household or office gets a whole /64, so rotating the host part of an address does not dodge a limit.
  return groups ? groups.slice(0, 4).map((group) => group.toString(16)).join(":") : null;
}

/** The client as the host reports it (Vercel sets x-forwarded-for itself): its address, or the /64 for IPv6, or "unknown". */
export function requestIp(headers: HeaderReader): string {
  return normalise(headers.get("x-forwarded-for")?.split(",")[0]) ?? normalise(headers.get("x-real-ip")) ?? "unknown";
}

/** One counter row per (name, who, fixed window). */
export function bucketKey(name: string, who: string, windowMs: number, now: number): string {
  return `app:${name}:${who}:${Math.floor(now / windowMs)}`;
}

export function retryAfterSeconds(windowMs: number, now: number): number {
  return Math.max(1, Math.ceil((windowMs - (now % windowMs)) / 1000));
}
