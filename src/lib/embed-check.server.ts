import "server-only";
import { frameableFromHeaders, type EmbedCheck } from "./embed-check";
import { appOrigin } from "./public-url";
import { PrivateTargetError, guardedFetch, readCapped } from "./safe-fetch";

const allowPrivate = () => process.env.EMBED_CHECK_ALLOW_PRIVATE === "true" && process.env.NODE_ENV !== "production";

const CHECK_INIT: RequestInit = {
  cache: "no-store",
  headers: { "user-agent": "Mozilla/5.0 (compatible; BrandsquarePreviewCheck/1.0)" },
};

/** Fetches the page and reads its framing headers. Never throws. */
export async function checkEmbed(url: string): Promise<EmbedCheck> {
  try {
    const res = await guardedFetch(url, { ...CHECK_INIT, signal: AbortSignal.timeout(10_000) }, { allowPrivate: allowPrivate() });
    await res.body?.cancel();
    if (!res.ok) return { frameable: false, note: `The site answered HTTP ${res.status}` };
    return frameableFromHeaders(
      res.headers.get("x-frame-options"),
      res.headers.get("content-security-policy"),
      appOrigin(),
    );
  } catch (error) {
    if (error instanceof PrivateTargetError) return { frameable: false, note: error.message };
    return { frameable: false, note: "Couldn't reach the site within 10 seconds" };
  }
}

/** Does the page's HTML include our click-tracking snippet? null when the page can't be fetched. */
export async function checkSnippet(url: string): Promise<boolean | null> {
  try {
    const res = await guardedFetch(url, { ...CHECK_INIT, signal: AbortSignal.timeout(10_000) }, { allowPrivate: allowPrivate() });
    if (!res.ok) {
      await res.body?.cancel();
      return null;
    }
    const html = await readCapped(res, 2_000_000);
    return html.includes("/embed/track.js");
  } catch {
    return null;
  }
}
