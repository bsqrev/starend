// The pure half of rate limiting. No imports: this file is compiled into the plain-node test build.
// The database half is rate-limit.server.ts.

type HeaderReader = { get(name: string): string | null };

/** The client address as the host reports it (Vercel sets x-forwarded-for itself), or "unknown". */
export function requestIp(headers: HeaderReader): string {
  const raw = headers.get("x-forwarded-for")?.split(",")[0] ?? headers.get("x-real-ip");
  const ip = raw?.trim();
  return ip && ip.length <= 64 && /^[0-9a-f:.]+$/i.test(ip) ? ip : "unknown";
}

/** One counter row per (name, who, fixed window). */
export function bucketKey(name: string, who: string, windowMs: number, now: number): string {
  return `app:${name}:${who}:${Math.floor(now / windowMs)}`;
}

export function retryAfterSeconds(windowMs: number, now: number): number {
  return Math.max(1, Math.ceil((windowMs - (now % windowMs)) / 1000));
}
