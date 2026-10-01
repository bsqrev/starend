// Where a visit came from, read from request headers. Only relative imports: this file is
// compiled into the plain-node test build.

export type VisitorGeo = {
  ipAddress: string | null;
  /** ISO 3166-1 alpha-2, upper case. */
  country: string | null;
  region: string | null;
  city: string | null;
};

type HeaderReader = { get(name: string): string | null };

/** Vercel URL-encodes city names (`S%C3%A3o%20Paulo`); a malformed value is kept as sent. */
function decoded(value: string | null): string | null {
  if (!value) return null;
  let text = value;
  try {
    text = decodeURIComponent(value);
  } catch {
    // keep the raw value
  }
  return text.trim().slice(0, 100) || null;
}

/** Loopback, private and link-local addresses: nothing to look up, and not worth storing. */
export function isPrivateIp(ip: string): boolean {
  const value = ip.toLowerCase();
  if (value === "::1" || value === "::" || value.startsWith("fe80:") || /^f[cd]/.test(value)) return true;
  const v4 = value.startsWith("::ffff:") ? value.slice(7) : value;
  const parts = v4.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part))) return false;
  const [a, b] = parts;
  return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
}

function clientIp(headers: HeaderReader): string | null {
  // On Vercel x-forwarded-for is set by the platform, so its first entry is the client.
  const raw = headers.get("x-forwarded-for")?.split(",")[0] ?? headers.get("x-real-ip");
  const ip = raw?.trim().slice(0, 64);
  if (!ip || !/^[0-9a-f:.]+$/i.test(ip) || isPrivateIp(ip)) return null;
  return ip;
}

export function visitorGeo(headers: HeaderReader): VisitorGeo {
  const country = headers.get("x-vercel-ip-country")?.trim().toUpperCase() ?? "";
  return {
    ipAddress: clientIp(headers),
    country: /^[A-Z]{2}$/.test(country) ? country : null,
    region: decoded(headers.get("x-vercel-ip-country-region")),
    city: decoded(headers.get("x-vercel-ip-city")),
  };
}

/** "Berlin, DE" style label for tables: city and country, falling back to whichever exists. */
export function locationLabel(place: { city?: string | null; region?: string | null; country?: string | null }): string {
  const country = place.country ? countryName(place.country) : null;
  return [place.city ?? place.region ?? null, country].filter(Boolean).join(", ");
}

export function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** "AS15169 Google LLC" becomes "Google LLC". ipinfo prefixes the organisation with its ASN. */
export function networkFromOrg(org: unknown): string | null {
  if (typeof org !== "string") return null;
  return org.replace(/^AS\d+\s+/i, "").trim().slice(0, 120) || null;
}
