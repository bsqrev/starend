import "server-only";
import { frameableFromHeaders, type EmbedCheck } from "./embed-check";
import { appOrigin } from "./public-url";

/** Fetches the page and reads its framing headers. Never throws. */
export async function checkEmbed(url: string): Promise<EmbedCheck> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; BrandsquarePreviewCheck/1.0)" },
    });
    await res.body?.cancel();
    if (!res.ok) return { frameable: false, note: `The site answered HTTP ${res.status}` };
    return frameableFromHeaders(
      res.headers.get("x-frame-options"),
      res.headers.get("content-security-policy"),
      appOrigin(),
    );
  } catch {
    return { frameable: false, note: "Couldn't reach the site within 10 seconds" };
  }
}
