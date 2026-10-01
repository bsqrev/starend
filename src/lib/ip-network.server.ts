import "server-only";
import { networkFromOrg } from "./visitor-geo";

/**
 * The network operator behind an IP (a company name on office networks, an ISP otherwise).
 * Off unless IPINFO_TOKEN is set, because it sends the visitor's IP to ipinfo.io. Never throws
 * and gives up after two seconds: a missing network name must not cost us the visit.
 */
export async function lookupNetwork(ip: string): Promise<string | null> {
  const token = process.env.IPINFO_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`https://ipinfo.io/${encodeURIComponent(ip)}/json`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const body: unknown = await res.json();
    return networkFromOrg(typeof body === "object" && body !== null ? (body as { org?: unknown }).org : null);
  } catch {
    return null;
  }
}
