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

/** Does the page's HTML include our click-tracking snippet? null when the page can't be fetched. */
export async function checkSnippet(url: string): Promise<boolean | null> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      headers: { "user-agent": "Mozilla/5.0 (compatible; BrandsquarePreviewCheck/1.0)" },
    });
    if (!res.ok) return null;
    const html = (await res.text()).slice(0, 2_000_000);
    return html.includes("/embed/track.js");
  } catch {
    return null;
  }
}
